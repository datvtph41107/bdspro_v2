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
	oldCode,err:=newCode(emailChangeCodeDigits)
	if err!=nil { authFailure(w,"old email code",err); return }
	newCodeValue,err:=newCode(emailChangeCodeDigits)
	if err!=nil { authFailure(w,"new email code",err); return }
	for newCodeValue==oldCode {
		newCodeValue,err=newCode(emailChangeCodeDigits)
		if err!=nil { authFailure(w,"new email code",err); return }
	}
	status,message:=http.StatusBadRequest,"invalid_or_expired_reauth_proof"
	var oldEmail string
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		user,err:=q.GetUserByID(ctx,s.UserID)
		if err!=nil { return err }
		if !user.PasswordHash.Valid { status,message=http.StatusConflict,"password_not_set"; return nil }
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
		oldEmail=user.Email
		expires:=time.Now().Add(codeTTL)
		if s.ExpiresAt.Time.Before(expires) { expires=s.ExpiresAt.Time }
		if s.IdleExpiresAt.Time.Before(expires) { expires=s.IdleExpiresAt.Time }
		err=q.UpsertEmailChangeRequest(ctx,db.UpsertEmailChangeRequestParams{
			SessionID:s.ID,OldEmail:oldEmail,NewEmail:req.NewEmail,
			OldCodeMac:a.codeMAC("email_change_old",oldEmail,oldCode,hash),
			NewCodeMac:a.codeMAC("email_change_new",req.NewEmail,newCodeValue,hash),
			ExpiresAt:dbTime(expires),
		})
		if err==nil { status,message=http.StatusAccepted,"email_change_verification_required" }
		return err
	})
	if err!=nil { authFailure(w,"request email change",err); return }
	if !active { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	if status==http.StatusTooManyRequests { w.Header().Set("Retry-After","60") }
	if status!=http.StatusAccepted { writeStatus(w,status,message); return }

	// No mail I/O while holding database locks. Both messages are required.
	oldErr:=a.deliverCode(r.Context(),oldEmail,oldCode,"BDSPro - Confirm your current email")
	newErr:=a.deliverCode(r.Context(),req.NewEmail,newCodeValue,"BDSPro - Verify your new email")
	if oldErr!=nil || newErr!=nil {
		log.Print("email change verification delivery failed")
		w.Header().Set("Retry-After","60")
		writeStatus(w,http.StatusServiceUnavailable,"delivery_failed")
		return
	}
	authJSON(w,status,map[string]any{"status":message,"newEmail":req.NewEmail,"expiresIn":int(codeTTL/time.Second),"retryAfter":60})
}

func (a *authService) verifyEmailChange(w http.ResponseWriter,r *http.Request) {
	var req struct {
		NewEmail string `json:"newEmail"`
		OldCode string `json:"oldCode"`
		NewCode string `json:"newCode"`
	}
	if !readAuthJSON(w,r,&req) { return }
	req.NewEmail=normalizeEmail(req.NewEmail)
	if !validEmail(req.NewEmail) || !validCode(req.OldCode, emailChangeCodeDigits) || !validCode(req.NewCode, emailChangeCodeDigits) {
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

	status,message:=http.StatusBadRequest,"invalid_or_expired_code"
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
		if v.OldEmail!=current.Email || v.NewEmail!=req.NewEmail || v.Attempts>=maxCodeAttempts ||
			!time.Now().Before(v.ExpiresAt.Time) || !current.PasswordHash.Valid { return nil }
		oldOK:=hmac.Equal(v.OldCodeMac,a.codeMAC("email_change_old",v.OldEmail,req.OldCode,hash))
		newOK:=hmac.Equal(v.NewCodeMac,a.codeMAC("email_change_new",v.NewEmail,req.NewCode,hash))
		if !oldOK || !newOK { return q.IncrementEmailChangeAttempts(ctx,s.ID) }

		_,err=q.GetUserByEmail(ctx,v.NewEmail)
		if err==nil { status,message=http.StatusConflict,"email_already_exists"; return nil }
		if !errors.Is(err,pgx.ErrNoRows) { return err }
		n,err:=q.UpdateUserEmail(ctx,db.UpdateUserEmailParams{ID:current.ID,OldEmail:v.OldEmail,NewEmail:v.NewEmail})
		if err!=nil { return err }
		if n!=1 { return errors.New("email change lost identity row") }
		if err:=q.DeleteEmailVerification(ctx,v.OldEmail);err!=nil { return err }
		if err:=q.DeleteEmailVerification(ctx,v.NewEmail);err!=nil { return err }
		if err:=q.DeletePasswordReset(ctx,current.ID);err!=nil { return err }
		if err:=q.DeletePasswordResetLink(ctx,current.ID);err!=nil { return err }
		if err:=q.DeleteUserReauthenticationProofs(ctx,current.ID);err!=nil { return err }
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
	for _,address:=range []string{user.Email,req.NewEmail} {
		if err:=a.mail.Send(r.Context(),mailMessage{
			To:address,Subject:"BDSPro security alert: email updated",
			Body:"Your BDSPro sign-in email was changed. All previous sessions ended. If this was not you, contact BDSPro support.",
		});err!=nil { log.Print("email change notification delivery failed") }
	}
	a.clearSelectedSessionCookie(w,r)
	authJSON(w,http.StatusOK,map[string]any{"status":"email_changed","email":req.NewEmail,"signInRequired":true})
}
