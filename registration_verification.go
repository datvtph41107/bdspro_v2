package main

import (
	"context"
	"crypto/hmac"
	"errors"
	"html"
	"net/http"
	"net/url"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

func registrationVerificationMessage(email, code, link string) mailMessage {
	return mailMessage{
		To: email, Subject: "BDSPro - Verify your account",
		Body: "Please use the code to complete your verification and get started with BDSPro.\n\n"+code+"\n\nThis code will expire in 10 minutes. Alternatively, use the link below in the browser where you started registration:\n\n"+link+"\n\nIf you've already verified your account, please ignore this email.",
		HTML: "<!doctype html><html><body style=\"font-family:Arial,sans-serif;color:#222;max-width:600px;margin:32px auto;padding:24px\"><h2>Verify your account</h2><p>Please use the code to complete your verification and get started with BDSPro.</p><p style=\"font-size:30px;letter-spacing:4px\">"+html.EscapeString(code)+"</p><p>This code will expire in 10 minutes. Alternatively, use the link below in the browser where you started registration.</p><p><a style=\"display:inline-block;background:#17665c;color:white;padding:14px 22px;border-radius:6px;text-decoration:none\" href=\""+html.EscapeString(link)+"\">Verify Email</a></p><p>If you've already verified your account, please ignore this email.</p></body></html>",
	}
}

func (a *authService) deliverRegistrationVerification(ctx context.Context, email, code, token string) error {
	link := a.frontendURL+"/auth/register/verify#"+url.Values{"email":{email},"token":{token}}.Encode()
	return a.mail.Send(ctx, registrationVerificationMessage(email,code,link))
}

func (a *authService) verifyRegistrationLink(w http.ResponseWriter,r *http.Request) {
	var req struct {
		Email string `json:"email"`
		BrowserToken string `json:"browserToken"`
		LinkToken string `json:"linkToken"`
	}
	if !readAuthJSON(w,r,&req) { return }
	req.Email=normalizeEmail(req.Email)
	browser,ok:=tokenHash(req.BrowserToken)
	link,valid:=tokenHash(req.LinkToken)
	if !validEmail(req.Email) || !ok || !valid {
		writeStatus(w,http.StatusBadRequest,"invalid_or_expired_verification_link"); return
	}
	if !a.allow(w,r,"register_link_verify",req.Email,15) { return }
	a.completeRegistration(w,r,req.Email,browser,"",link)
}

// Both proof paths use the same identity lock and transaction. The link
// requires both mailbox capability and original browser capability so an
// unsolicited verification link cannot activate an attacker's chosen password.
func (a *authService) completeRegistration(w http.ResponseWriter,r *http.Request,email string,browser []byte,code string,link []byte) {
	var result userResponse
	verified:=false
	failure:="invalid_or_expired_code"
	if link!=nil { failure="invalid_or_expired_verification_link" }
	err:=a.emailTx(r.Context(),email,func(ctx context.Context,tx pgx.Tx)error{
		q:=db.New(tx)
		v,err:=q.GetEmailVerification(ctx,email)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err!=nil { return err }
		if v.VerifiedUserID.Valid || !hmac.Equal(v.BrowserHash,browser) || !time.Now().Before(v.ExpiresAt.Time) { return nil }
		if link!=nil {
			if !hmac.Equal(v.LinkHash,link) { return nil }
		} else {
			if v.Attempts>=maxCodeAttempts { return nil }
			if !hmac.Equal(v.CodeMac,a.registrationCodeMAC(email,code,browser)) {
				return q.IncrementEmailVerificationAttempts(ctx,email)
			}
		}
		_,err=q.GetUserByEmail(ctx,email)
		if err==nil { return nil }
		if !errors.Is(err,pgx.ErrNoRows) { return err }
		user,err:=q.CreateVerifiedUser(ctx,db.CreateVerifiedUserParams{DisplayName:"",Email:email,Username:v.Username,GoogleAutoLinkAllowed:eligibleGmailAddress(email),PasswordHash:pgtype.Text{String:v.PasswordHash,Valid:true}})
		if err!=nil { return err }
		n,err:=q.CompleteEmailVerification(ctx,db.CompleteEmailVerificationParams{Email:email,VerifiedUserID:pgtype.Int8{Int64:user.ID,Valid:true},ExpiresAt:dbTime(time.Now().Add(registrationReceiptTTL))})
		if err!=nil { return err }
		if n!=1 { return errors.New("registration completion lost pending proof") }
		result=toUserResponse(user)
		verified=true
		return nil
	})
	if err!=nil {
		if violatesUniqueConstraint(err,"users_username_unique") { writeStatus(w,http.StatusConflict,"username_already_exists"); return }
		if violatesUniqueConstraint(err,"users_email_unique") { writeStatus(w,http.StatusBadRequest,failure); return }
		authFailure(w,"complete registration",err); return
	}
	if !verified { writeStatus(w,http.StatusBadRequest,failure); return }
	a.notifyWelcome(r.Context(),result.Email)
	authJSON(w,http.StatusCreated,result)
}

// A browser-bound completion receipt, not an authentication credential.
// No account lookup by email alone and no session issued from this endpoint.
func (a *authService) registrationStatus(w http.ResponseWriter,r *http.Request) {
	var req proofRequest
	browser,ok:=a.readProof(w,r,&req,"register_status",false)
	if !ok { return }
	status:="invalid_challenge"
	var timing map[string]any
	err:=a.emailTx(r.Context(),req.Email,func(ctx context.Context,tx pgx.Tx)error{
		q:=db.New(tx)
		v,err:=q.GetEmailVerification(ctx,req.Email)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err!=nil { return err }
		if !hmac.Equal(v.BrowserHash,browser) { return nil }
		if !v.VerifiedUserID.Valid {
			if time.Since(v.SentAt.Time)>=registrationResendTTL{return nil}
			status="verification_required"
			if !time.Now().Before(v.ExpiresAt.Time) { status="verification_expired" }
			timing=registrationTiming(v,status)
			return nil
		}
		if !time.Now().Before(v.ExpiresAt.Time) { return nil }
		user,err:=q.GetUserByID(ctx,v.VerifiedUserID.Int64)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err!=nil { return err }
		if user.Email==req.Email && user.EmailVerifiedAt.Valid { status="account_verified" }
		return nil
	})
	if err!=nil { authFailure(w,"registration status",err); return }
	if status=="invalid_challenge" { writeStatus(w,http.StatusBadRequest,status); return }
	if timing!=nil{authJSON(w,http.StatusOK,timing);return}
	writeStatus(w,http.StatusOK,status)
}

func remainingSeconds(deadline time.Time) int {
	left:=time.Until(deadline)
	if left<=0{return 0}
	return int((left+time.Second-1)/time.Second)
}

// Separate the validity of an issued code/link from the ability to resend
// using the original browser capability.
func registrationTiming(v db.EmailVerification,status string) map[string]any {
	return map[string]any{
		"status":status,
		"expiresAt":v.ExpiresAt.Time,
		"resendUntil":v.SentAt.Time.Add(registrationResendTTL),
		"retryAfter":remainingSeconds(v.SentAt.Time.Add(resendInterval)),
	}
}
