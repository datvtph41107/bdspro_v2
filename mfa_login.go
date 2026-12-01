package main

import (
	"bytes"
	"context"
	"errors"
	"net/http"
	"strconv"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

var (
	errMFABrowserRequired = errors.New("MFA browser proof required")
	errMFAUnavailable = errors.New("MFA credential unavailable")
	errMFAProofInvalid = errors.New("invalid or expired MFA login proof")
	errMFAFactorInvalid = errors.New("invalid MFA factor")
)

func mfaTransport(r *http.Request) string {
	if cookieSession(r).issue {
		return "cookie"
	}
	return "bearer"
}

func writeMFALoginError(w http.ResponseWriter, err error) bool {
	switch {
	case errors.Is(err, errMFABrowserRequired):
		writeStatus(w, http.StatusBadRequest, "mfa_browser_proof_required")
	case errors.Is(err, errMFAUnavailable):
		writeStatus(w, http.StatusServiceUnavailable, "mfa_unavailable")
	case errors.Is(err, errMFAProofInvalid):
		writeStatus(w, http.StatusUnauthorized, "invalid_or_expired_mfa_proof")
	case errors.Is(err, errMFAFactorInvalid):
		writeStatus(w, http.StatusUnauthorized, "invalid_mfa_code")
	default:
		return false
	}
	return true
}

func writeMFARequired(w http.ResponseWriter, proof string) {
	authJSON(w, http.StatusAccepted, map[string]any{
		"status": "mfa_required", "loginProof": proof, "expiresIn": 300,
	})
}

// Called only after primary authentication and under the canonical identity
// lock. A nonempty proof is an instruction NOT to create a session. Errors
// must roll back all primary-authentication side effects.
func (a *authService) beginMFALogin(ctx context.Context, q *db.Queries, r *http.Request, userID int64, method, subject string, browserHash []byte, stay bool) (string, error) {
	credential, err := q.GetUserTOTPCredential(ctx, userID)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", nil
	}
	if err != nil {
		return "", err
	}
	if len(browserHash) != 32 || cookieSession(r).id != "" || len(r.Header.Values("Authorization")) != 0 {
		return "", errMFABrowserRequired
	}
	// A missing or wrong encryption key never converts an enabled credential
	// into a password-only account. Also require it for recovery-code login.
	if _, err := openTOTPSecret(a.totpKey.Key, a.totpKey.ID, userID, credential.Generation, credential.SecretEnvelope); err != nil {
		return "", errMFAUnavailable
	}
	// Deliberately keep one current login proof per account for this initial
	// runtime. Starting another login invalidates older unfinished logins,
	// not existing sessions and not the shared attempt budget.
	if _, err := q.DeleteUserMFALoginProofs(ctx, userID); err != nil {
		return "", err
	}
	token, err := newToken()
	if err != nil {
		return "", err
	}
	hash, _ := tokenHash(token)
	n, err := q.PutMFALoginProof(ctx, db.PutMFALoginProofParams{
		TokenHash: hash, BrowserHash: browserHash, PrimaryMethod: method,
		GoogleSubject: subject, StaySignedIn: stay, Transport: mfaTransport(r),
		UserID: userID, Generation: credential.Generation,
	})
	if err != nil {
		return "", err
	}
	if n != 1 {
		return "", errMFAProofInvalid
	}
	return token, nil
}

// Shared association operation. Caller has both identity locks and has
// revalidated the association policy; for MFA users the factor and login
// proof must already have been consumed in this transaction.
func associateGoogleSignIn(ctx context.Context, q *db.Queries, userID int64, subject string) error {
	if err := q.CreateOAuthAccount(ctx, db.CreateOAuthAccountParams{UserID: userID, Provider: googleProvider, ProviderUserID: subject}); err != nil {
		return err
	}
	if err := q.DisableGoogleAutoLink(ctx, userID); err != nil {
		return err
	}
	return invalidateSignInChange(ctx, q, userID, "google_linked")
}

func (a *authService) completeMFALogin(w http.ResponseWriter, r *http.Request) {
	var req struct {
		LoginProof string `json:"loginProof"`
		BrowserToken string `json:"browserToken"`
		Factor string `json:"factor"`
		Code string `json:"code"`
	}
	if !readAuthJSON(w, r, &req) {
		return
	}
	proofHash, proofOK := tokenHash(req.LoginProof)
	browserHash, browserOK := tokenHash(req.BrowserToken)
	if !proofOK || !browserOK || cookieSession(r).id != "" || len(r.Header.Values("Authorization")) != 0 ||
		(req.Factor != "totp" && req.Factor != "recovery") || len(req.Code) > 64 {
		writeStatus(w, http.StatusBadRequest, "invalid_request")
		return
	}
	arg := db.GetMFALoginProofParams{TokenHash: proofHash, BrowserHash: browserHash, Transport: mfaTransport(r)}
	ctx, cancel := context.WithTimeout(r.Context(), a.timeout)
	q := db.New(a.pool)
	hint, err := q.GetMFALoginProof(ctx, arg)
	if err != nil {
		cancel()
		if errors.Is(err, pgx.ErrNoRows) {
			writeMFALoginError(w, errMFAProofInvalid)
		} else {
			authFailure(w, "discover MFA proof", err)
		}
		return
	}
	user, err := q.GetUserByID(ctx, hint.UserID)
	cancel()
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			writeMFALoginError(w, errMFAProofInvalid)
		} else {
			authFailure(w, "discover MFA identity", err)
		}
		return
	}
	if !a.allow(w, r, "mfa_complete", strconv.FormatInt(user.ID, 10), 30) || !a.acquire(w) {
		return
	}
	defer func() { <-a.work }()

	// Commit the attempt independently. No factor evaluation occurs before
	// the reservation, and protected-action rollback cannot refund it.
	ctx, cancel = context.WithTimeout(r.Context(), a.timeout)
	n, err := q.ReserveMFAVerificationAttempt(ctx, db.ReserveMFAVerificationAttemptParams{UserID: hint.UserID, Generation: hint.Generation})
	cancel()
	if err != nil {
		authFailure(w, "reserve MFA attempt", err)
		return
	}
	if n != 1 {
		writeStatus(w, http.StatusTooManyRequests, "try_later")
		return
	}
	token, err := newToken()
	if err != nil {
		authFailure(w, "MFA session token", err)
		return
	}
	hash, _ := tokenHash(token)
	var issued db.Session
	var current db.User
	var linkedNow bool
	var method string

	finish := func(ctx context.Context, q *db.Queries) error {
		proof, err := q.GetMFALoginProof(ctx, arg)
		if errors.Is(err, pgx.ErrNoRows) {
			return errMFAProofInvalid
		}
		if err != nil {
			return err
		}
		if proof.UserID != hint.UserID || !bytes.Equal(proof.Generation, hint.Generation) ||
			proof.PrimaryMethod != hint.PrimaryMethod || proof.GoogleSubject != hint.GoogleSubject {
			return errMFAProofInvalid
		}
		current, err = q.GetUserByID(ctx, proof.UserID)
		if err != nil {
			return err
		}
		if current.Email != user.Email || !current.EmailVerifiedAt.Valid {
			return errMFAProofInvalid
		}
		method = proof.PrimaryMethod
		switch method {
		case "password":
			if !current.PasswordHash.Valid {
				return errMFAProofInvalid
			}
		case "google":
			mapping, err := q.GetOAuthAccount(ctx, db.GetOAuthAccountParams{Provider: googleProvider, ProviderUserID: proof.GoogleSubject})
			if errors.Is(err, pgx.ErrNoRows) {
				return errMFAProofInvalid
			}
			if err != nil {
				return err
			}
			if mapping.UserID != current.ID {
				return errMFAProofInvalid
			}
		case "google_association":
			// Primary auth already validated the authoritative Gmail address.
			// Email/credential changes invalidate proofs in their transactions.
			if !canAutoLinkGoogle(current, googleProfile{Sub: proof.GoogleSubject, Email: current.Email, EmailVerified: true}) {
				return errMFAProofInvalid
			}
			if _, err := q.GetOAuthAccount(ctx, db.GetOAuthAccountParams{Provider: googleProvider, ProviderUserID: proof.GoogleSubject}); err == nil {
				return errMFAProofInvalid
			} else if !errors.Is(err, pgx.ErrNoRows) {
				return err
			}
			if _, err := q.GetUserOAuthAccount(ctx, db.GetUserOAuthAccountParams{UserID: current.ID, Provider: googleProvider}); err == nil {
				return errMFAProofInvalid
			} else if !errors.Is(err, pgx.ErrNoRows) {
				return err
			}
		default:
			return errMFAProofInvalid
		}
		credential, err := q.GetUserTOTPCredential(ctx, current.ID)
		if errors.Is(err, pgx.ErrNoRows) {
			return errMFAProofInvalid
		}
		if err != nil {
			return err
		}
		if !bytes.Equal(credential.Generation, proof.Generation) {
			return errMFAProofInvalid
		}
		secret, err := openTOTPSecret(a.totpKey.Key, a.totpKey.ID, current.ID, credential.Generation, credential.SecretEnvelope)
		if err != nil {
			return errMFAUnavailable
		}
		var consumed int64
		if req.Factor == "totp" {
			step, valid := matchTOTP(secret, req.Code, time.Now())
			if !valid {
				return errMFAFactorInvalid
			}
			consumed, err = q.ConsumeTOTPStep(ctx, db.ConsumeTOTPStepParams{UserID: current.ID, Generation: proof.Generation, Step: step})
		} else {
			codeHash, valid := recoveryCodeHash(req.Code)
			if !valid {
				return errMFAFactorInvalid
			}
			consumed, err = q.ConsumeTOTPRecoveryCode(ctx, db.ConsumeTOTPRecoveryCodeParams{UserID: current.ID, Generation: proof.Generation, CodeHash: codeHash[:]})
		}
		if err != nil {
			return err
		}
		if consumed != 1 {
			return errMFAFactorInvalid
		}
		consumed, err = q.ConsumeMFALoginProof(ctx, db.ConsumeMFALoginProofParams{
			UserID: current.ID, Generation: proof.Generation, TokenHash: proofHash,
			BrowserHash: browserHash, Transport: arg.Transport,
		})
		if err != nil {
			return err
		}
		if consumed != 1 {
			return errMFAProofInvalid
		}
		if method == "google_association" {
			if err := associateGoogleSignIn(ctx, q, current.ID, proof.GoogleSubject); err != nil {
				return err
			}
			linkedNow = true
			method = "google"
		}
		issued, err = issueSession(ctx, q, r, current.ID, hash, method, proof.StaySignedIn)
		return err
	}
	if hint.PrimaryMethod == "password" {
		err = a.emailTx(r.Context(), user.Email, func(ctx context.Context, tx pgx.Tx) error {
			return finish(ctx, db.New(tx))
		})
	} else {
		err = a.googleTx(r.Context(), hint.GoogleSubject, func(ctx context.Context, q *db.Queries) error {
			if err := q.LockIdentity(ctx, "email:"+user.Email); err != nil {
				return err
			}
			return finish(ctx, q)
		})
	}
	if err != nil {
		if !writeMFALoginError(w, err) {
			authFailure(w, "complete MFA login", err)
		}
		return
	}
	if linkedNow {
		ctx, cancel := context.WithTimeout(r.Context(), a.mail.cfg.Timeout)
		a.notifySignInChange(ctx, current.Email, "Google sign-in was connected to your BDSPro account during sign-in.")
		a.notifySignIn(ctx, r, current.Email, method, issued.CreatedAt.Time, false)
		cancel()
	} else {
		a.notifySignIn(r.Context(), r, current.Email, method, issued.CreatedAt.Time, false)
	}
	a.writeLoginSession(w, r, toUserResponse(current), issued, token)
}
