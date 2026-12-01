package main

import (
	"bytes"
	"context"
	"errors"
	"net/http"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

var (
	errMFARequired = errors.New("fresh MFA factor required")
	errMFABudget   = errors.New("MFA attempt budget exhausted")
)

// Caller holds the identity lock, reserved an attempt independently and
// commits the protected action together with factor consumption.
func (a *authService) consumeMFAFactor(ctx context.Context, q *db.Queries, credential db.UserTotpCredential, factor, code string) error {
	secret, err := openTOTPSecret(a.totpKey.Key, a.totpKey.ID, credential.UserID, credential.Generation, credential.SecretEnvelope)
	if err != nil {
		return errMFAUnavailable
	}
	var n int64
	switch factor {
	case "totp":
		step, valid := matchTOTP(secret, code, time.Now())
		if !valid {
			return errMFAFactorInvalid
		}
		n, err = q.ConsumeTOTPStep(ctx, db.ConsumeTOTPStepParams{UserID: credential.UserID, Generation: credential.Generation, Step: step})
	case "recovery":
		hash, valid := recoveryCodeHash(code)
		if !valid {
			return errMFAFactorInvalid
		}
		n, err = q.ConsumeTOTPRecoveryCode(ctx, db.ConsumeTOTPRecoveryCodeParams{UserID: credential.UserID, Generation: credential.Generation, CodeHash: hash[:]})
	default:
		return errMFAFactorInvalid
	}
	if err != nil {
		return err
	}
	if n != 1 {
		return errMFAFactorInvalid
	}
	return nil
}

// Discovery is not authorization. Reserve against the active session's user
// and generation outside the protected transaction. Recheck both under lock.
// Charge admitted attempts even when password or subsequent action fails.
func (a *authService) reserveSessionMFA(r *http.Request, sessionHash []byte, factor, code string) ([]byte, error) {
	ctx, cancel := context.WithTimeout(r.Context(), a.timeout)
	defer cancel()
	q := db.New(a.pool)
	user, err := q.GetSessionUser(ctx, sessionHash)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil // existing session transaction rejects invalid sessions
	}
	if err != nil {
		return nil, err
	}
	credential, err := q.GetUserTOTPCredential(ctx, user.ID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	if (factor != "totp" && factor != "recovery") || code == "" || len(code) > 64 {
		return nil, errMFARequired
	}
	n, err := q.ReserveMFAVerificationAttempt(ctx, db.ReserveMFAVerificationAttemptParams{
		UserID: user.ID, Generation: credential.Generation,
	})
	if err != nil {
		return nil, err
	}
	if n != 1 {
		return nil, errMFABudget
	}
	return credential.Generation, nil
}

// A credential appearing or changing since discovery requires a new request.
func (a *authService) consumeSessionMFA(ctx context.Context, q *db.Queries, userID int64, generation []byte, factor, code string) error {
	credential, err := q.GetUserTOTPCredential(ctx, userID)
	if errors.Is(err, pgx.ErrNoRows) {
		if len(generation) != 0 {
			return errMFAProofInvalid
		}
		return nil
	}
	if err != nil {
		return err
	}
	if len(generation) == 0 || !bytes.Equal(generation, credential.Generation) {
		return errMFARequired
	}
	return a.consumeMFAFactor(ctx, q, credential, factor, code)
}
