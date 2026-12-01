package main

import (
	"context"
	"errors"
	"net/http"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

// Read the credential and remaining recovery count under the same identity
// lock used by lifecycle mutations. This is a status snapshot, not a proof
// authorizing an account change. No secret, generation or hash leaves here.
func (a *authService) mfaStatus(w http.ResponseWriter, r *http.Request) {
	hash, ok := bearerHash(r)
	if !ok {
		writeStatus(w, http.StatusUnauthorized, "invalid_session")
		return
	}
	var response struct {
		Enabled                bool  `json:"enabled"`
		PasswordConfigured     bool  `json:"passwordConfigured"`
		RecoveryCodesRemaining int64 `json:"recoveryCodesRemaining"`
	}
	active, err := a.sessionTx(r, hash, func(ctx context.Context, q *db.Queries, s db.Session) error {
		user, err := q.GetUserByID(ctx, s.UserID)
		if err != nil {
			return err
		}
		response.PasswordConfigured = user.PasswordHash.Valid
		credential, err := q.GetUserTOTPCredential(ctx, user.ID)
		if errors.Is(err, pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}
		response.Enabled = true
		response.RecoveryCodesRemaining, err = q.CountTOTPRecoveryCodes(ctx, db.CountTOTPRecoveryCodesParams{
			UserID: user.ID, Generation: credential.Generation,
		})
		return err
	})
	if err != nil {
		authFailure(w, "read MFA status", err)
		return
	}
	if !active {
		writeStatus(w, http.StatusUnauthorized, "invalid_session")
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	authJSON(w, http.StatusOK, response)
}
