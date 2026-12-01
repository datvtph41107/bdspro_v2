package main

import (
	"context"
	"errors"
	"html"
	"log"
	"net/http"
	"net/url"
	"strconv"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

// Google does not support forcing Google Account reauthentication.
// A separate current-mailbox proof is supported only for verified,
// passwordless accounts with an existing Google identity. It is not
// a Google credential check and never authorizes other security actions.
func emailChangeAllowed(ctx context.Context,q *db.Queries,user db.User) (bool,error) {
	if !user.EmailVerifiedAt.Valid { return false,nil }
	if user.PasswordHash.Valid { return true,nil }
	_,err:=q.GetUserOAuthAccount(ctx,db.GetUserOAuthAccountParams{UserID:user.ID,Provider:googleProvider})
	if errors.Is(err,pgx.ErrNoRows) { return false,nil }
	return err==nil,err
}

func (a *authService) requestEmailChangeReauth(w http.ResponseWriter,r *http.Request) {
	hash,ok:=a.securityActor(w,r,"email_change_mailbox_reauth")
	if !ok { return }
	defer func(){ <-a.work }()
	token,err:=newToken()
	if err!=nil { authFailure(w,"email change mailbox token",err);return }
	proofHash,_:=tokenHash(token)
	status,message:=http.StatusConflict,"mailbox_reauth_unavailable"
	var email string
	var sessionID int64
	var deadline time.Time
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		user,err:=q.GetUserByID(ctx,s.UserID)
		if err!=nil { return err }
		if user.PasswordHash.Valid { return nil }
		if _,err:=q.GetUserTOTPCredential(ctx,user.ID);err==nil { return errMFARequired } else if !errors.Is(err,pgx.ErrNoRows) { return err }
		allowed,err:=emailChangeAllowed(ctx,q,user)
		if err!=nil || !allowed { return err }
		deadline=time.Now().Add(reauthenticationTTL)
		if s.ExpiresAt.Time.Before(deadline) { deadline=s.ExpiresAt.Time }
		if s.IdleExpiresAt.Time.Before(deadline) { deadline=s.IdleExpiresAt.Time }
		n,err:=q.IssueReauthenticationProof(ctx,db.IssueReauthenticationProofParams{
			SessionID:s.ID,Purpose:changeEmailPurpose,TokenHash:proofHash,ExpiresAt:dbTime(deadline),
		})
		if err!=nil { return err }
		if n!=1 { status,message=http.StatusUnauthorized,"invalid_session";return nil }
		email,sessionID=user.Email,s.ID
		status,message=http.StatusAccepted,"current_email_verification_required"
		return nil
	})
	if err!=nil { if !writeMFALoginError(w,err) { authFailure(w,"email change mailbox reauth",err) };return }
	if !active { writeStatus(w,http.StatusUnauthorized,"invalid_session");return }
	if status!=http.StatusAccepted { writeStatus(w,status,message);return }
	link:=a.frontendURL+"/auth/email/change/authorize#"+url.Values{
		"session":{strconv.FormatInt(sessionID,10)},"token":{token},
	}.Encode()
	if err:=a.mail.Send(r.Context(),mailMessage{
		To:email,Subject:"BDSPro - Confirm your current email",
		Body:"You requested to change your BDSPro email. Open this link in the browser where you made the request:\n\n"+link+"\n\nExpires within 5 minutes or sooner if the session ends. Ignore this message if you did not request the change.",
		HTML:"<!doctype html><html><body><h2>Confirm your current email</h2><p>Open this link in the browser where you requested the change.</p><p><a href=\""+html.EscapeString(link)+"\">Continue email change</a></p><p>Expires within 5 minutes or sooner if the session ends. Ignore if unexpected.</p></body></html>",
	});err!=nil { log.Print("email change mailbox verification delivery failed");writeStatus(w,http.StatusServiceUnavailable,"delivery_failed");return }
	authJSON(w,status,map[string]any{"status":message,"expiresIn":max(0,int(time.Until(deadline)/time.Second))})
}
