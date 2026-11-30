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
)

func (a *authService) forgotPassword(w http.ResponseWriter,r *http.Request) {
	var req struct { Email string `json:"email"` }
	if !readAuthJSON(w,r,&req) {
		return
	}
	req.Email = normalizeEmail(req.Email)
	if !validEmail(req.Email) {
		writeStatus(w,http.StatusBadRequest,"invalid_request")
		return
	}
	if !a.allow(w,r,"forgot",req.Email,5) {
		return
	}
	browser,err := newToken()
	if err != nil {
		authFailure(w,"recovery token",err)
		return
	}
	browserHash,_ := tokenHash(browser)
	code,err := newCode()
	if err != nil {
		authFailure(w,"recovery code",err)
		return
	}
	send := false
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
		var sent time.Time
		err = tx.QueryRow(ctx,"SELECT sent_at FROM password_resets WHERE user_id=$1",user.ID).Scan(&sent)
		if err == nil && time.Since(sent) < resendInterval {
			return nil
		}
		if err != nil && !errors.Is(err,pgx.ErrNoRows) {
			return err
		}
		if _,err := tx.Exec(ctx,"DELETE FROM password_resets WHERE user_id=$1",user.ID); err != nil {
			return err
		}
		_,err = tx.Exec(ctx,"INSERT INTO password_resets (user_id,browser_hash,code_mac,expires_at,sent_at) VALUES ($1,$2,$3,$4,now())",user.ID,browserHash,a.codeMAC("reset",req.Email,code,browserHash),time.Now().Add(codeTTL))
		send = err == nil
		return err
	})
	if err != nil {
		authFailure(w,"forgot password",err)
		return
	}
	if send {
		if err := a.deliverCode(r.Context(),req.Email,code,"BDSPro - Đặt lại mật khẩu"); err != nil {
			log.Print("password recovery email delivery failed")
		}
	}
	// Same body shape for unknown email, cooldown and delivery failure.
	authJSON(w,http.StatusAccepted,map[string]string{"status":"recovery_requested","browserToken":browser})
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
		var stored,mac,resetHash []byte
		var attempts int
		var expires time.Time
		err = tx.QueryRow(ctx,"SELECT browser_hash,code_mac,reset_hash,attempts,expires_at FROM password_resets WHERE user_id=$1",user.ID).Scan(&stored,&mac,&resetHash,&attempts,&expires)
		if errors.Is(err,pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}
		if resetHash != nil || !hmac.Equal(stored,browser) || attempts >= maxCodeAttempts || !time.Now().Before(expires) {
			return nil
		}
		if !hmac.Equal(mac,a.codeMAC("reset",req.Email,req.Code,browser)) {
			_,err := tx.Exec(ctx,"UPDATE password_resets SET attempts=attempts+1 WHERE user_id=$1",user.ID)
			return err
		}
		_,err = tx.Exec(ctx,"UPDATE password_resets SET reset_hash=$2,expires_at=$3 WHERE user_id=$1",user.ID,hash,time.Now().Add(resetTTL))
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
		var stored []byte
		var expires time.Time
		err = tx.QueryRow(ctx,"SELECT reset_hash,expires_at FROM password_resets WHERE user_id=$1",user.ID).Scan(&stored,&expires)
		if errors.Is(err,pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}
		if !hmac.Equal(stored,hash) || !time.Now().Before(expires) {
			return nil
		}
		if _,err = tx.Exec(ctx,"UPDATE users SET password=$2,updated_at=now() WHERE id=$1",user.ID,password); err != nil {
			return err
		}
		if _,err = tx.Exec(ctx,"DELETE FROM sessions WHERE user_id=$1",user.ID); err != nil {
			return err
		}
		if _,err = tx.Exec(ctx,"DELETE FROM password_resets WHERE user_id=$1",user.ID); err != nil {
			return err
		}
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
	writeStatus(w,http.StatusOK,"password_reset")
}
