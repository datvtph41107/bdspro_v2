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
		if err := persistRecoveryCodes(ctx, q, user.ID, generation, codes); err != nil {
			return err
		}
		// A security change invalidates outstanding authorization and other
		// sessions. The verified issuing session remains valid.
		if err := invalidateAccountProofs(ctx, q, user.ID); err != nil {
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
	writeRecoveryCodes(w, status, message, codes)
	if err := a.mail.Send(r.Context(),renderMail(r.Context(),"recovery_replaced",email,mailTemplateData{})); err != nil {
		log.Print("recovery regeneration notification delivery failed")
	}
}
