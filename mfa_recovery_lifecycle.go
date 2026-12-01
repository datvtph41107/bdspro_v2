package main

import (
	"bytes"
	"context"
	"errors"
	"log"
	"net/http"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

// Private until the complete MFA lifecycle and client have been accepted.
// A regeneration does not replace the authenticator or reset its replay counter.
func (a *authService) regenerateRecoveryCodes(w http.ResponseWriter, r *http.Request) {
	var req struct {
		CurrentPassword string `json:"currentPassword"`
		Factor          string `json:"factor"`
		Code            string `json:"code"`
	}
	if !readAuthJSON(w, r, &req) {
		return
	}
	if req.CurrentPassword == "" || len(req.CurrentPassword) > 256 {
		writeStatus(w, http.StatusBadRequest, "invalid_request")
		return
	}
	hash, ok := a.securityActor(w, r, "mfa_recovery_regenerate")
	if !ok {
		return
	}
	defer func() { <-a.work }()
	generation, err := a.reserveSessionMFA(r, hash, req.Factor, req.Code)
	if err != nil {
		if !writeMFALoginError(w, err) {
			authFailure(w, "reserve recovery regeneration", err)
		}
		return
	}
	status, message := http.StatusUnauthorized, "invalid_credentials"
	var codes []recoveryCode
	var email string
	active, err := a.sessionTx(r, hash, func(ctx context.Context, q *db.Queries, s db.Session) error {
		user, err := q.GetUserByID(ctx, s.UserID)
		if err != nil {
			return err
		}
		if !user.PasswordHash.Valid {
			status, message = http.StatusConflict, "password_not_set"
			return nil
		}
		if !verifyPassword(req.CurrentPassword, user.PasswordHash.String) {
			return nil
		}
		credential, err := q.GetUserTOTPCredential(ctx, user.ID)
		if errors.Is(err, pgx.ErrNoRows) {
			status, message = http.StatusConflict, "mfa_not_enabled"
			return nil
		}
		if err != nil {
			return err
		}
		// Never allow the non-MFA branch of consumeSessionMFA to authorize
		// a recovery mutation. An existing credential and reservation are mandatory.
		if len(generation) == 0 || !bytes.Equal(generation, credential.Generation) {
			return errMFARequired
		}
		if err := a.consumeMFAFactor(ctx, q, credential, req.Factor, req.Code); err != nil {
			return err
		}
		codes, err = newRecoveryCodes()
		if err != nil {
			return err
		}
		if _, err := q.DeleteTOTPRecoveryCodes(ctx, db.DeleteTOTPRecoveryCodesParams{UserID: user.ID, Generation: generation}); err != nil {
			return err
		}
		for _, code := range codes {
			n, err := q.CreateTOTPRecoveryCode(ctx, db.CreateTOTPRecoveryCodeParams{
				UserID: user.ID, Generation: generation, CodeHash: code.Hash[:],
			})
			if err != nil {
				return err
			}
			if n != 1 {
				return errors.New("recovery replacement lost credential")
			}
		}
		// A security change invalidates outstanding authorization and other
		// sessions. The verified issuing session remains valid.
		if err := invalidateMFAChangeProofs(ctx, q, user.ID); err != nil {
			return err
		}
		if _, err := q.RevokeOtherSessions(ctx, db.RevokeOtherSessionsParams{UserID: user.ID, CurrentID: s.ID}); err != nil {
			return err
		}
		if err:=q.RecordRecoveryRegeneration(ctx,user.ID);err!=nil{return err}
		email = user.Email
		status, message = http.StatusOK, "recovery_codes_regenerated"
		return nil
	})
	if err != nil {
		if !writeMFALoginError(w, err) {
			authFailure(w, "regenerate recovery codes", err)
		}
		return
	}
	if !active {
		writeStatus(w, http.StatusUnauthorized, "invalid_session")
		return
	}
	if status != http.StatusOK {
		writeStatus(w, status, message)
		return
	}
	raw := make([]string, 0, len(codes))
	for _, code := range codes {
		raw = append(raw, code.Code)
	}
	w.Header().Set("Cache-Control", "no-store")
	authJSON(w, status, map[string]any{"status": message, "recoveryCodes": raw})
	if err := a.mail.Send(r.Context(), mailMessage{
		To: email, Subject: "BDSPro security alert: recovery codes replaced",
		Body: "Your BDSPro recovery codes were replaced and other sessions ended. If you did not make this change, contact BDSPro support.",
	}); err != nil {
		log.Print("recovery regeneration notification delivery failed")
	}
}

// Invalidate outstanding authorization after an MFA lifecycle mutation.
// Caller holds the identity lock; session revocation is selected separately
// by the operation and must commit in this same transaction.
func invalidateMFAChangeProofs(ctx context.Context, q *db.Queries, userID int64) error {
	if err := q.DeleteUserReauthenticationProofs(ctx, userID); err != nil {
		return err
	}
	if err := q.DeleteUserEmailChangeRequests(ctx, userID); err != nil {
		return err
	}
	if err := q.DeletePasswordResetLink(ctx, userID); err != nil {
		return err
	}
	if _, err := q.DeleteUserMFALoginProofs(ctx, userID); err != nil {
		return err
	}
	_, err := q.DeleteUserPendingTOTPEnrollments(ctx, userID)
	return err
}
