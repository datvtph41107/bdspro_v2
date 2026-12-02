package main

import (
	"context"
	"crypto/hmac"
	"errors"
	"net/http"
	"net/url"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

func registrationVerificationMessage(email, code, link string) mailMessage {
	return renderMail(context.Background(),"registration",email,mailTemplateData{Code:code,Link:link,Minutes:int(registrationVerificationTTL/time.Minute)})
}

func (a *authService) deliverRegistrationVerification(ctx context.Context, email, code, token string) error {
	link := a.frontendURL+"/auth/register/verify#"+url.Values{"email":{email},"token":{token}}.Encode()
	return a.mail.Send(ctx, renderMail(ctx,"registration",email,mailTemplateData{Code:code,Link:link,Minutes:int(registrationVerificationTTL/time.Minute)}))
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
		if err := reserveUsername(ctx, q, v.Username); err != nil { return err }
		user,err:=q.CreateVerifiedUser(ctx,db.CreateVerifiedUserParams{DisplayName:"",Email:email,Username:v.Username,GoogleAutoLinkAllowed:eligibleGmailAddress(email),PasswordHash:pgtype.Text{String:v.PasswordHash,Valid:true}})
		if err!=nil { return err }
		if err := q.RecordSecurityEvent(ctx, db.RecordSecurityEventParams{UserID:user.ID, Event:"account.created"}); err != nil { return err }
		n,err:=q.CompleteEmailVerification(ctx,db.CompleteEmailVerificationParams{Email:email,VerifiedUserID:pgtype.Int8{Int64:user.ID,Valid:true},ExpiresAt:dbTime(time.Now().Add(registrationReceiptTTL))})
		if err!=nil { return err }
		if n!=1 { return errors.New("registration completion lost pending proof") }
		result=toUserResponse(user)
		verified=true
		return nil
	})
	if err!=nil {
		if errors.Is(err, errUsernameAlreadyExists) { writeStatus(w,http.StatusConflict,"username_already_exists"); return }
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
