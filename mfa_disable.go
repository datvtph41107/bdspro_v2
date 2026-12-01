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

// Private until lifecycle/client/key acceptance. Email recovery alone never
// authorizes retirement of an enrolled authenticator.
func (a *authService) disableTOTP(w http.ResponseWriter, r *http.Request) {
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
	hash, ok := a.securityActor(w, r, "mfa_disable")
	if !ok {
		return
	}
	defer func() { <-a.work }()
	generation, err := a.reserveSessionMFA(r, hash, req.Factor, req.Code)
	if err != nil {
		if !writeMFALoginError(w, err) {
			authFailure(w, "reserve MFA disable", err)
		}
		return
	}
	status, message := http.StatusUnauthorized, "invalid_credentials"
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
		if len(generation) == 0 || !bytes.Equal(generation, credential.Generation) {
			return errMFARequired
		}
		if err := a.consumeMFAFactor(ctx, q, credential, req.Factor, req.Code); err != nil {
			return err
		}
		if err := invalidateMFAChangeProofs(ctx, q, user.ID); err != nil {
			return err
		}
		n, err := q.DeleteUserTOTPCredential(ctx, db.DeleteUserTOTPCredentialParams{
			UserID: user.ID, Generation: generation,
		})
		if err != nil {
			return err
		}
		if n != 1 {
			return errMFAProofInvalid
		}
		// A downgrade of authentication policy ends every prior session.
		// No authenticated session is issued from this operation.
		if _, err := q.RevokeUserSessions(ctx, db.RevokeUserSessionsParams{UserID: user.ID, Reason: "mfa_disabled"}); err != nil {
			return err
		}
		email = user.Email
		status, message = http.StatusOK, "mfa_disabled"
		return nil
	})
	if err != nil {
		if !writeMFALoginError(w, err) {
			authFailure(w, "disable MFA", err)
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
	a.clearSelectedSessionCookie(w, r)
	w.Header().Set("Cache-Control", "no-store")
	authJSON(w, status, map[string]any{"status": message, "signInRequired": true})
	if err := a.mail.Send(r.Context(), mailMessage{
		To: email, Subject: "BDSPro security alert: two-factor authentication disabled",
		Body: "Two-factor authentication was disabled on your BDSPro account and all previous sessions ended. If you did not make this change, contact BDSPro support.",
	}); err != nil {
		log.Print("MFA disable notification delivery failed")
	}
}
