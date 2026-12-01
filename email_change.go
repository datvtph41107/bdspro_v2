package main

import (
	"context"
	"crypto/hmac"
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

const emailChangeLinkTTL = 10 * time.Minute

func emailChangeVerificationMessage(email,link string) mailMessage {
	return mailMessage{
		To:email,Subject:"BDSPro - Verify your new email",
		Body:"To confirm your new BDSPro email, open this link in the browser where you requested the change and confirm it:\n\n"+link+"\n\nThis link expires within 10 minutes, or sooner if your session expires. If you did not request this change, ignore the link and review your account security.",
		HTML:"<!doctype html><html><body><h2>Verify your new email</h2><p>Open this link in the browser where you requested the change.</p><p><a href=\""+html.EscapeString(link)+"\">Verify Email</a></p><p>This link expires within 10 minutes, or sooner if your session expires. If you did not request this change, ignore it.</p></body></html>",
	}
}

// A new address is not reserved while verification is pending. Registration
// and the final change compete under the same email locks and UNIQUE guard.
func (a *authService) requestEmailChange(w http.ResponseWriter,r *http.Request) {
	var req struct {
		NewEmail string `json:"newEmail"`
		ReauthToken string `json:"reauthToken"`
	}
	if !readAuthJSON(w,r,&req) { return }
	req.NewEmail=normalizeEmail(req.NewEmail)
	proofHash,ok:=tokenHash(req.ReauthToken)
	if !ok || !validEmail(req.NewEmail) { writeStatus(w,http.StatusBadRequest,"invalid_request"); return }
	hash,ok:=a.securityActor(w,r,"email_change_request")
	if !ok { return }
	defer func(){ <-a.work }()
	if !a.allow(w,r,"email_change_destination",req.NewEmail,5) { return }
	token,err:=newToken()
	if err!=nil { authFailure(w,"email change link",err); return }
	linkHash,_:=tokenHash(token)
	status,message:=http.StatusBadRequest,"invalid_or_expired_reauth_proof"
	var sessionID int64
	var deadline time.Time
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		user,err:=q.GetUserByID(ctx,s.UserID)
		if err!=nil { return err }
		allowed,err:=emailChangeAllowed(ctx,q,user)
		if err!=nil { return err }
		if !allowed { status,message=http.StatusConflict,"mailbox_reauth_unavailable"; return nil }
		if req.NewEmail==user.Email { status,message=http.StatusBadRequest,"email_unchanged"; return nil }
		// Consume proof even on conflict/cooldown: the next request must
		// reauthenticate; only a successful verification can change email.
		n,err:=q.ConsumeReauthenticationProof(ctx,db.ConsumeReauthenticationProofParams{
			SessionID:s.ID,Purpose:changeEmailPurpose,TokenHash:proofHash,
		})
		if err!=nil || n==0 { return err }
		_,err=q.GetUserByEmail(ctx,req.NewEmail)
		if err==nil { status,message=http.StatusConflict,"email_already_exists"; return nil }
		if !errors.Is(err,pgx.ErrNoRows) { return err }
		previous,err:=q.GetEmailChangeRequest(ctx,s.ID)
		if err==nil && time.Since(previous.SentAt.Time)<resendInterval {
			status,message=http.StatusTooManyRequests,"resend_cooldown"; return nil
		}
		if err!=nil && !errors.Is(err,pgx.ErrNoRows) { return err }
		sessionID=s.ID
		expires:=time.Now().Add(emailChangeLinkTTL)
		if s.ExpiresAt.Time.Before(expires) { expires=s.ExpiresAt.Time }
		if s.IdleExpiresAt.Time.Before(expires) { expires=s.IdleExpiresAt.Time }
		deadline=expires
		err=q.UpsertEmailChangeRequest(ctx,db.UpsertEmailChangeRequestParams{
			SessionID:s.ID,OldEmail:user.Email,NewEmail:req.NewEmail,
			LinkHash:linkHash,ExpiresAt:dbTime(expires),
		})
		if err==nil { status,message=http.StatusAccepted,"email_change_verification_required" }
		return err
	})
	if err!=nil { authFailure(w,"request email change",err); return }
	if !active { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	if status==http.StatusTooManyRequests { w.Header().Set("Retry-After","60") }
	if status!=http.StatusAccepted { writeStatus(w,status,message); return }

	// The fragment is not sent in the initial HTTP GET. The link alone
	// cannot authorize a change: verification needs the issuing session.
	link:=a.frontendURL+"/auth/email/change/verify#"+url.Values{
		"session":{strconv.FormatInt(sessionID,10)},"email":{req.NewEmail},"token":{token},
	}.Encode()
	if err:=a.mail.Send(r.Context(),emailChangeVerificationMessage(req.NewEmail,link)); err!=nil {
		log.Print("email change verification delivery failed")
		w.Header().Set("Retry-After","60")
		writeStatus(w,http.StatusServiceUnavailable,"delivery_failed")
		return
	}
	authJSON(w,status,map[string]any{"status":message,"newEmail":req.NewEmail,"expiresIn":max(0,int(time.Until(deadline)/time.Second)),"retryAfter":60})
}

func (a *authService) verifyEmailChange(w http.ResponseWriter,r *http.Request) {
	var req struct {
		NewEmail string `json:"newEmail"`
		LinkToken string `json:"linkToken"`
	}
	if !readAuthJSON(w,r,&req) { return }
	req.NewEmail=normalizeEmail(req.NewEmail)
	linkHash,valid:=tokenHash(req.LinkToken)
	if !validEmail(req.NewEmail) || !valid {
		writeStatus(w,http.StatusBadRequest,"invalid_request"); return
	}
	hash,ok:=a.securityActor(w,r,"email_change_verify")
	if !ok { return }
	defer func(){ <-a.work }()
	ctx,cancel:=context.WithTimeout(r.Context(),a.timeout)
	user,err:=db.New(a.pool).GetSessionUser(ctx,hash)
	cancel()
	if errors.Is(err,pgx.ErrNoRows) { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	if err!=nil { authFailure(w,"email change actor",err); return }

	status,message:=http.StatusBadRequest,"invalid_or_expired_email_change_link"
	// No provider lock here. The existing provider subject remains attached
	// to the immutable user ID. Lock both email names before re-reading.
	err=a.emailsTx(r.Context(),[]string{user.Email,req.NewEmail},func(ctx context.Context,tx pgx.Tx) error {
		q:=db.New(tx)
		s,err:=q.GetActiveSession(ctx,hash)
		if errors.Is(err,pgx.ErrNoRows) { status,message=http.StatusUnauthorized,"invalid_session"; return nil }
		if err!=nil { return err }
		current,err:=q.GetUserByID(ctx,s.UserID)
		if err!=nil { return err }
		if current.ID!=user.ID || current.Email!=user.Email {
			status,message=http.StatusUnauthorized,"invalid_session"; return nil
		}
		v,err:=q.GetEmailChangeRequest(ctx,s.ID)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err!=nil { return err }
		if v.OldEmail!=current.Email || v.NewEmail!=req.NewEmail ||
			!time.Now().Before(v.ExpiresAt.Time) ||
			!hmac.Equal(v.LinkHash,linkHash) { return nil }
		allowed,err:=emailChangeAllowed(ctx,q,current)
		if err!=nil || !allowed { return err }

		_,err=q.GetUserByEmail(ctx,v.NewEmail)
		if err==nil { status,message=http.StatusConflict,"email_already_exists"; return nil }
		if !errors.Is(err,pgx.ErrNoRows) { return err }
		n,err:=q.UpdateUserEmail(ctx,db.UpdateUserEmailParams{ID:current.ID,OldEmail:v.OldEmail,NewEmail:v.NewEmail})
		if err!=nil { return err }
		if n!=1 { return errors.New("email change lost identity row") }
		if err:=q.DeleteEmailVerification(ctx,v.OldEmail);err!=nil { return err }
		if err:=q.DeleteEmailVerification(ctx,v.NewEmail);err!=nil { return err }
		if err:=q.DeletePasswordResetLink(ctx,current.ID);err!=nil { return err }
		if err:=q.DeleteUserReauthenticationProofs(ctx,current.ID);err!=nil { return err }
		if _,err:=q.DeleteUserMFALoginProofs(ctx,current.ID);err!=nil { return err }
		if _,err:=q.DeleteUserPendingTOTPEnrollments(ctx,current.ID);err!=nil { return err }
		if err:=q.DeleteUserEmailChangeRequests(ctx,current.ID);err!=nil { return err }
		if _,err:=q.RevokeUserSessions(ctx,db.RevokeUserSessionsParams{UserID:current.ID,Reason:"email_changed"});err!=nil { return err }
		status,message=http.StatusOK,"email_changed"
		return nil
	})
	if err!=nil {
		if violatesUniqueConstraint(err,"users_email_unique") { writeStatus(w,http.StatusConflict,"email_already_exists"); return }
		authFailure(w,"verify email change",err); return
	}
	if status!=http.StatusOK { writeStatus(w,status,message); return }
	// Best-effort notifications after commit. No secrets or new email in
	// the old mailbox notification; do not expose the replacement address.
	notifyCtx,notifyCancel:=context.WithTimeout(r.Context(),a.mail.cfg.Timeout)
	defer notifyCancel()
	for _,address:=range []string{user.Email,req.NewEmail} {
		if err:=a.mail.Send(notifyCtx,mailMessage{
			To:address,Subject:"BDSPro security alert: email updated",
			Body:"Your BDSPro sign-in email was changed. All previous sessions ended. If this was not you, contact BDSPro support.",
		});err!=nil { log.Print("email change notification delivery failed") }
	}
	a.clearSelectedSessionCookie(w,r)
	authJSON(w,http.StatusOK,map[string]any{"status":"email_changed","email":req.NewEmail,"signInRequired":true})
}
