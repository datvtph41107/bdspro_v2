package main

import (
	"context"
	"crypto/hmac"
	"errors"
	"net/http"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

type resetRequest struct {
	Email string `json:"email"`
	ResetToken string `json:"resetToken"`
	Password string `json:"password"`
}

func (a *authService) resetPassword(w http.ResponseWriter,r *http.Request) {
	var req resetRequest
	if !readAuthJSON(w,r,&req) {
		return
	}
	req.Email = normalizeEmail(req.Email)
	hash,ok := tokenHash(req.ResetToken)
	if !validEmail(req.Email) || !ok || !validPassword(req.Password) {
		writeStatus(w,http.StatusBadRequest,"invalid_request")
		return
	}
	if !a.allow(w,r,"reset",req.Email,10) || !a.acquire(w) {
		return
	}
	defer func(){ <-a.work }()
	if a.passwordBlocked(req.Password,req.Email,"") {writeStatus(w,400,"password_blocked");return}
	password,err := hashPassword(req.Password)
	if err != nil {
		authFailure(w,"hash replacement password",err)
		return
	}
	changed := false
	err = a.emailTx(r.Context(),req.Email,func(ctx context.Context,tx pgx.Tx) error {
		q := db.New(tx)
		user,err := q.GetUserByEmail(ctx,req.Email)
		if errors.Is(err,pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}
		if !user.EmailVerifiedAt.Valid {
			return nil
		}
		// Only an emailed reset link authorizes a password change.
		// Registration codes and unrelated security proofs cannot authorize recovery.
		link, err := q.GetPasswordResetLink(ctx,user.ID)
		if err != nil && !errors.Is(err,pgx.ErrNoRows) { return err }
		valid := err == nil && hmac.Equal(link.TokenHash,hash) && time.Now().Before(link.ExpiresAt.Time)
		if !valid { return nil }
		if a.passwordBlocked(req.Password,user.Email,user.Username.String){return workspaceProblem(400,"password_blocked")}
		if err = q.UpdateUserPassword(ctx, db.UpdateUserPasswordParams{ID:user.ID, PasswordHash:pgtype.Text{String:password,Valid:true}}); err != nil {
			return err
		}
		if _, err = q.RevokeUserSessions(ctx, db.RevokeUserSessionsParams{UserID: user.ID, Reason: "password_reset"}); err != nil {
			return err
		}
		if err = q.DeletePasswordResetLink(ctx,user.ID); err != nil { return err }
		if err = q.DeleteUserReauthenticationProofs(ctx,user.ID); err != nil { return err }
		if _,err = q.DeleteUserMFALoginProofs(ctx,user.ID);err!=nil { return err }
		if _,err = q.DeleteUserPendingTOTPEnrollments(ctx,user.ID);err!=nil { return err }
		if err = q.DeleteUserEmailChangeRequests(ctx,user.ID); err != nil { return err }
		changed = true
		return nil
	})
	if err != nil {
		writeWorkspaceError(w,err)
		return
	}
	if !changed {
		writeStatus(w,http.StatusBadRequest,"invalid_or_expired_reset_token")
		return
	}
	a.notifyPasswordChanged(r.Context(),req.Email)
	writeStatus(w,http.StatusOK,"password_reset")
}
