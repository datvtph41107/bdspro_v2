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
	a.writeMFAStatus(w, r, a.mfaEnrollmentEnabled, true)
}

// Capability is selected by the server's registered routes, not by client
// headers, user input or the presence of an encryption key.
func (a *authService) writeMFAStatus(w http.ResponseWriter, r *http.Request, lifecycleAvailable bool, management ...bool) {
	hash, ok := bearerHash(r)
	if !ok {
		writeStatus(w, http.StatusUnauthorized, "invalid_session")
		return
	}
	var response struct {
		Enabled                bool  `json:"enabled"`
		PasswordConfigured     bool  `json:"passwordConfigured"`
		RecoveryCodesRemaining int64 `json:"recoveryCodesRemaining"`
		EnrollmentAvailable bool `json:"enrollmentAvailable,omitempty"`
		ManagementAvailable bool `json:"managementAvailable,omitempty"`
	}
	active, err := a.sessionTx(r, hash, func(ctx context.Context, q *db.Queries, s db.Session) error {
		user, err := q.GetUserByID(ctx, s.UserID)
		if err != nil {
			return err
		}
		response.PasswordConfigured = user.PasswordHash.Valid
		credential, err := q.GetUserTOTPCredential(ctx, user.ID)
		if errors.Is(err, pgx.ErrNoRows) {
			response.EnrollmentAvailable = lifecycleAvailable && response.PasswordConfigured && len(a.totpKey.Key)==32 && a.totpKey.ID!=0
			return nil
		}
		if err != nil {
			return err
		}
		response.Enabled = true
		manage := lifecycleAvailable
		if len(management) != 0 { manage = management[0] }
		response.ManagementAvailable = manage && response.PasswordConfigured && len(a.totpKey.Key)==32 && a.totpKey.ID!=0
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
