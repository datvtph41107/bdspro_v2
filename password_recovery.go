package main

import (
	"context"
	"crypto/hmac"
	"errors"
	"log"
	"net/http"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

// Forgot starts recovery. A repeated request carrying the existing browser
// token is idempotent; resend is a separate operation. A request without a
// matching challenge receives the same public response even on cooldown or
// unknown account. The token in that case is a decoy, not proof of delivery.
func (a *authService) forgotPassword(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Email string `json:"email"`
		BrowserToken string `json:"browserToken"`
	}
	if !readAuthJSON(w,r,&req) { return }
	req.Email = normalizeEmail(req.Email)
	if !validEmail(req.Email) {
		writeStatus(w,http.StatusBadRequest,"invalid_request")
		return
	}
	if !a.allow(w,r,"forgot",req.Email,5) { return }
	browser,err := newToken()
	if err != nil { authFailure(w,"recovery token",err); return }
	browserHash,_ := tokenHash(browser)
	previousHash,previousOK := tokenHash(req.BrowserToken)
	code,err := newCode()
	if err != nil { authFailure(w,"recovery code",err); return }
	send := false
	err = a.emailTx(r.Context(),req.Email,func(ctx context.Context,tx pgx.Tx) error {
		q := db.New(tx)
		user,err := q.GetUserByEmail(ctx,req.Email)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err != nil { return err }
		if !user.EmailVerifiedAt.Valid { return nil }
		v,err := q.GetPasswordReset(ctx,user.ID)
		if err == nil {
			if previousOK && hmac.Equal(v.BrowserHash,previousHash) && time.Since(v.SentAt.Time)<24*time.Hour {
				browser = req.BrowserToken
				return nil
			}
			// Never replace an active verified reset proof or an OTP on cooldown.
			if (v.ResetHash != nil && time.Now().Before(v.ExpiresAt.Time)) ||
				time.Since(v.SentAt.Time)<resendInterval { return nil }
		} else if !errors.Is(err,pgx.ErrNoRows) { return err }
		if err := q.DeletePasswordReset(ctx,user.ID); err != nil { return err }
		err = q.CreatePasswordReset(ctx,db.CreatePasswordResetParams{
			UserID:user.ID, BrowserHash:browserHash,
			CodeMac:a.codeMAC("reset",req.Email,code,browserHash),
			ExpiresAt:dbTime(time.Now().Add(codeTTL)),
		})
		send = err == nil
		return err
	})
	if err != nil { authFailure(w,"forgot password",err); return }
	if send {
		if err := a.deliverCode(r.Context(),req.Email,code,"BDSPro - Đặt lại mật khẩu"); err != nil {
			log.Print("password recovery email delivery failed")
		}
	}
	// Do not reveal account existence or SMTP status on a public request.
	authJSON(w,http.StatusAccepted,map[string]any{
		"status":"recovery_requested","browserToken":browser,"retryAfter":60,
	})
}

func (a *authService) resendPasswordReset(w http.ResponseWriter,r *http.Request) {
	var req proofRequest
	browser,ok := a.readProof(w,r,&req,"reset_resend",false)
	if !ok { return }
	code,err := newCode()
	if err != nil { authFailure(w,"reset resend code",err); return }
	status := http.StatusBadRequest
	message := "invalid_challenge"
	err = a.emailTx(r.Context(),req.Email,func(ctx context.Context,tx pgx.Tx) error {
		q := db.New(tx)
		user,err := q.GetUserByEmail(ctx,req.Email)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err != nil { return err }
		if !user.EmailVerifiedAt.Valid { return nil }
		v,err := q.GetPasswordReset(ctx,user.ID)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err != nil { return err }
		if !hmac.Equal(v.BrowserHash,browser) || time.Since(v.SentAt.Time)>=24*time.Hour { return nil }
		if v.ResetHash != nil {
			message = "reset_already_verified"
			return nil
		}
		if time.Since(v.SentAt.Time)<resendInterval {
			status,message = http.StatusTooManyRequests,"resend_cooldown"
			return nil
		}
		err = q.RenewPasswordReset(ctx,db.RenewPasswordResetParams{
			UserID:user.ID, CodeMac:a.codeMAC("reset",req.Email,code,browser),
			ExpiresAt:dbTime(time.Now().Add(codeTTL)),
		})
		if err == nil { status,message = http.StatusAccepted,"verification_required" }
		return err
	})
	if err != nil { authFailure(w,"resend password reset",err); return }
	if status == http.StatusTooManyRequests { w.Header().Set("Retry-After","60") }
	if status != http.StatusAccepted { writeStatus(w,status,message); return }
	if err := a.deliverCode(r.Context(),req.Email,code,"BDSPro - Đặt lại mật khẩu"); err != nil {
		log.Print("password recovery resend delivery failed")
		w.Header().Set("Retry-After","60")
		writeStatus(w,http.StatusServiceUnavailable,"delivery_failed")
		return
	}
	authJSON(w,status,map[string]any{"status":message,"retryAfter":60})
}

func (a *authService) verifyReset(w http.ResponseWriter,r *http.Request) {
	var req proofRequest
	browser,ok := a.readProof(w,r,&req,"reset_verify",true)
	if !ok {
		return
	}
	token,err := newToken()
	if err != nil {
		authFailure(w,"reset token",err)
		return
	}
	hash,_ := tokenHash(token)
	verified := false
	err = a.emailTx(r.Context(),req.Email,func(ctx context.Context,tx pgx.Tx) error {
		user,err := db.New(tx).GetUserByEmail(ctx,req.Email)
		if errors.Is(err,pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}
		if !user.EmailVerifiedAt.Valid {
			return nil
		}
		q := db.New(tx)
		v, err := q.GetPasswordReset(ctx,user.ID)
		if errors.Is(err,pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}
		if v.ResetHash != nil || !hmac.Equal(v.BrowserHash,browser) || v.Attempts >= maxCodeAttempts || !time.Now().Before(v.ExpiresAt.Time) {
			return nil
		}
		if !hmac.Equal(v.CodeMac,a.codeMAC("reset",req.Email,req.Code,browser)) {
			return q.IncrementPasswordResetAttempts(ctx,user.ID)
		}
		err = q.VerifyPasswordReset(ctx, db.VerifyPasswordResetParams{UserID:user.ID, ResetHash:hash, ExpiresAt:dbTime(time.Now().Add(resetTTL))})
		verified = err == nil
		return err
	})
	if err != nil {
		authFailure(w,"verify reset",err)
		return
	}
	if !verified {
		writeStatus(w,http.StatusBadRequest,"invalid_or_expired_code")
		return
	}
	authJSON(w,http.StatusOK,map[string]string{"status":"reset_verified","resetToken":token})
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
	password,err := hashPassword(req.Password)
	if err != nil {
		authFailure(w,"hash replacement password",err)
		return
	}
	changed := false
	err = a.emailTx(r.Context(),req.Email,func(ctx context.Context,tx pgx.Tx) error {
		user,err := db.New(tx).GetUserByEmail(ctx,req.Email)
		if errors.Is(err,pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}
		if !user.EmailVerifiedAt.Valid {
			return nil
		}
		q := db.New(tx)
		v, err := q.GetPasswordReset(ctx,user.ID)
		if err != nil && !errors.Is(err,pgx.ErrNoRows) { return err }
		valid := err == nil && hmac.Equal(v.ResetHash,hash) && time.Now().Before(v.ExpiresAt.Time)
		if !valid {
			link, err := q.GetPasswordResetLink(ctx,user.ID)
			if err != nil && !errors.Is(err,pgx.ErrNoRows) { return err }
			valid = err == nil && hmac.Equal(link.TokenHash,hash) && time.Now().Before(link.ExpiresAt.Time)
		}
		if !valid { return nil }
		if err = q.UpdateUserPassword(ctx, db.UpdateUserPasswordParams{ID:user.ID, PasswordHash:pgtype.Text{String:password,Valid:true}}); err != nil {
			return err
		}
		if _, err = q.RevokeUserSessions(ctx, db.RevokeUserSessionsParams{UserID: user.ID, Reason: "password_reset"}); err != nil {
			return err
		}
		if err = q.DeletePasswordReset(ctx,user.ID); err != nil {
			return err
		}
		if err = q.DeletePasswordResetLink(ctx,user.ID); err != nil { return err }
		if err = q.DeleteUserReauthenticationProofs(ctx,user.ID); err != nil { return err }
		if err = q.DeleteUserEmailChangeRequests(ctx,user.ID); err != nil { return err }
		changed = true
		return nil
	})
	if err != nil {
		authFailure(w,"reset password",err)
		return
	}
	if !changed {
		writeStatus(w,http.StatusBadRequest,"invalid_or_expired_reset_token")
		return
	}
	a.notifyPasswordChanged(r.Context(),req.Email)
	writeStatus(w,http.StatusOK,"password_reset")
}
