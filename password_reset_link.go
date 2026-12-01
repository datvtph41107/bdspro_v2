package main

import (
	"context"
	"crypto/hmac"
	"errors"
	"log"
	"net/http"
	"net/url"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

// BDSPro policy: short-lived, single-use recovery capability.
// This is not a published Postman reset-link duration.
const resetLinkTTL = 30*time.Minute

// Public response is intentionally the same whether an account exists or
// delivery succeeds. Only the email recipient receives the reset capability.
func (a *authService) forgotPasswordLink(w http.ResponseWriter,r *http.Request) {
	var req struct { Email string `json:"email"` }
	if !readAuthJSON(w,r,&req) { return }
	req.Email=normalizeEmail(req.Email)
	if !validEmail(req.Email) { writeStatus(w,http.StatusBadRequest,"invalid_request"); return }
	if !a.allow(w,r,"forgot_link",req.Email,5) { return }
	token,err:=newToken()
	if err!=nil { authFailure(w,"reset link token",err); return }
	hash,_:=tokenHash(token)
	send:=false
	err=a.emailTx(r.Context(),req.Email,func(ctx context.Context,tx pgx.Tx) error {
		q:=db.New(tx)
		user,err:=q.GetUserByEmail(ctx,req.Email)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err!=nil { return err }
		if !user.EmailVerifiedAt.Valid { return nil }
		old,err:=q.GetPasswordResetLink(ctx,user.ID)
		if err==nil && time.Since(old.SentAt.Time)<resendInterval { return nil }
		if err!=nil && !errors.Is(err,pgx.ErrNoRows) { return err }
		err=q.UpsertPasswordResetLink(ctx,db.UpsertPasswordResetLinkParams{UserID:user.ID,TokenHash:hash,ExpiresAt:dbTime(time.Now().Add(resetLinkTTL))})
		send=err==nil
		return err
	})
	if err!=nil { authFailure(w,"create reset link",err); return }
	if send {
		// Fragment avoids transmitting the token to the frontend HTTP server.
		link:=a.frontendURL+"/auth/password/reset#"+url.Values{"email":{req.Email},"token":{token}}.Encode()
		err=a.mail.Send(r.Context(),mailMessage{To:req.Email,Subject:"BDSPro password reset",
			Body:"Dear BDSPro user,\n\nWe received a request to reset your password. Open this link to set a new password:\n\n"+link+"\n\nThis link is valid for a single use and expires in 30 minutes. If you did not request this, ignore this email."})
		if err!=nil { log.Print("password reset link delivery failed") }
	}
	authJSON(w,http.StatusAccepted,map[string]any{"status":"recovery_requested","retryAfter":60})
}

// Validation does not consume the link. The password update transaction
// checks it again and consumes both reset methods after changing the password.
func (a *authService) validatePasswordResetLink(w http.ResponseWriter,r *http.Request) {
	var req struct { Email string `json:"email"`; ResetToken string `json:"resetToken"` }
	if !readAuthJSON(w,r,&req) { return }
	req.Email=normalizeEmail(req.Email)
	hash,ok:=tokenHash(req.ResetToken)
	if !validEmail(req.Email) || !ok { writeStatus(w,http.StatusBadRequest,"invalid_or_expired_reset_token"); return }
	if !a.allow(w,r,"reset_link_validate",req.Email,15) { return }
	ctx,cancel:=context.WithTimeout(r.Context(),a.timeout)
	defer cancel()
	q:=db.New(a.pool)
	user,err:=q.GetUserByEmail(ctx,req.Email)
	if err!=nil && !errors.Is(err,pgx.ErrNoRows) { authFailure(w,"validate reset link user",err); return }
	if err==nil && user.EmailVerifiedAt.Valid {
		link,err:=q.GetPasswordResetLink(ctx,user.ID)
		if err!=nil && !errors.Is(err,pgx.ErrNoRows) { authFailure(w,"validate reset link",err); return }
		if err==nil && hmac.Equal(link.TokenHash,hash) && time.Now().Before(link.ExpiresAt.Time) {
			writeStatus(w,http.StatusOK,"reset_link_valid"); return
		}
	}
	writeStatus(w,http.StatusBadRequest,"invalid_or_expired_reset_token")
}
