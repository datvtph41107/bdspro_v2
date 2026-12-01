package main

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"errors"
	"log"
	"net/http"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

// Private candidate handlers: do not register in newRouter until lifecycle,
// client compatibility and key restore acceptance are complete.
func (a *authService) startTOTPEnrollment(w http.ResponseWriter, r *http.Request) {
	var req struct {
		CurrentPassword string `json:"currentPassword"`
	}
	if !readAuthJSON(w,r,&req) { return }
	if req.CurrentPassword=="" || len(req.CurrentPassword)>256 {
		writeStatus(w,http.StatusBadRequest,"invalid_request"); return
	}
	hash,ok:=a.securityActor(w,r,"mfa_enrollment_start")
	if !ok { return }
	defer func(){ <-a.work }()
	if len(a.totpKey.Key)!=32 || a.totpKey.ID==0 {
		writeMFALoginError(w,errMFAUnavailable); return
	}
	status,message:=http.StatusUnauthorized,"invalid_credentials"
	var generation []byte
	var uri string
	var deadline time.Time
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		user,err:=q.GetUserByID(ctx,s.UserID)
		if err!=nil { return err }
		if !user.PasswordHash.Valid {
			status,message=http.StatusConflict,"password_not_set"; return nil
		}
		if !verifyPassword(req.CurrentPassword,user.PasswordHash.String) { return nil }
		if _,err:=q.GetUserTOTPCredential(ctx,user.ID);err==nil {
			status,message=http.StatusConflict,"mfa_already_enabled"; return nil
		} else if !errors.Is(err,pgx.ErrNoRows) { return err }
		secret,err:=newTOTPSecret()
		if err!=nil { return err }
		generation=make([]byte,totpGenerationSize)
		if _,err:=rand.Read(generation);err!=nil { return err }
		uri,err=totpProvisioningURI(secret,user.Email)
		if err!=nil { return err }
		envelope,err:=sealTOTPSecret(a.totpKey.Key,a.totpKey.ID,user.ID,generation,secret)
		if err!=nil { return err }
		n,err:=q.PutPendingTOTPEnrollment(ctx,db.PutPendingTOTPEnrollmentParams{
			SessionID:s.ID, Generation:generation, SecretEnvelope:envelope,
		})
		if err!=nil { return err }
		if n!=1 { return errMFAProofInvalid }
		pending,err:=q.GetPendingTOTPEnrollment(ctx,db.GetPendingTOTPEnrollmentParams{SessionID:s.ID,Generation:generation})
		if err!=nil { return err }
		deadline=pending.ExpiresAt.Time
		status,message=http.StatusOK,"mfa_enrollment_pending"
		return nil
	})
	if err!=nil { if !writeMFALoginError(w,err) { authFailure(w,"start MFA enrollment",err) }; return }
	if !active { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	if status!=http.StatusOK { writeStatus(w,status,message); return }
	w.Header().Set("Cache-Control","no-store")
	authJSON(w,status,map[string]any{
		"status":message,"generation":base64.RawURLEncoding.EncodeToString(generation),
		"provisioningURI":uri,"expiresAt":deadline,
	})
}

func enrollmentGeneration(value string) ([]byte,bool) {
	if len(value)!=base64.RawURLEncoding.EncodedLen(totpGenerationSize) { return nil,false }
	gen,err:=base64.RawURLEncoding.DecodeString(value)
	return gen,err==nil && len(gen)==totpGenerationSize && base64.RawURLEncoding.EncodeToString(gen)==value
}

func (a *authService) confirmTOTPEnrollment(w http.ResponseWriter,r *http.Request) {
	var req struct {
		Generation string `json:"generation"`
		Code string `json:"code"`
	}
	if !readAuthJSON(w,r,&req) { return }
	gen,ok:=enrollmentGeneration(req.Generation)
	if !ok || len(req.Code)!=totpDigits {
		writeStatus(w,http.StatusBadRequest,"invalid_request"); return
	}
	hash,ok:=a.securityActor(w,r,"mfa_enrollment_confirm")
	if !ok { return }
	defer func(){ <-a.work }()
	status,message:=http.StatusBadRequest,"invalid_or_expired_enrollment"
	var codes []recoveryCode
	var email string
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		user,err:=q.GetUserByID(ctx,s.UserID)
		if err!=nil { return err }
		if !user.PasswordHash.Valid { status,message=http.StatusConflict,"password_not_set"; return nil }
		if _,err:=q.GetUserTOTPCredential(ctx,user.ID);err==nil {
			status,message=http.StatusConflict,"mfa_already_enabled"; return nil
		} else if !errors.Is(err,pgx.ErrNoRows) { return err }
		pending,err:=q.GetPendingTOTPEnrollment(ctx,db.GetPendingTOTPEnrollmentParams{SessionID:s.ID,Generation:gen})
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err!=nil { return err }
		secret,err:=openTOTPSecret(a.totpKey.Key,a.totpKey.ID,user.ID,gen,pending.SecretEnvelope)
		if err!=nil { return errMFAUnavailable }
		step,valid:=matchTOTP(secret,req.Code,time.Now())
		if !valid { status,message=http.StatusUnauthorized,"invalid_mfa_code"; return nil }
		codes,err=newRecoveryCodes()
		if err!=nil { return err }
		n,err:=q.ActivatePendingTOTPCredential(ctx,db.ActivatePendingTOTPCredentialParams{SessionID:s.ID, Generation:gen, Step:step})
		if err!=nil { return err }
		if n!=1 { return errMFAProofInvalid }
		for _,code:=range codes {
			n,err:=q.CreateTOTPRecoveryCode(ctx,db.CreateTOTPRecoveryCodeParams{UserID:user.ID,Generation:gen,CodeHash:code.Hash[:]})
			if err!=nil { return err }
			if n!=1 { return errors.New("recovery issuance lost credential") }
		}
		// Old proofs were issued under a weaker security policy.
		if err:=q.DeleteUserReauthenticationProofs(ctx,user.ID);err!=nil { return err }
		if err:=q.DeleteUserEmailChangeRequests(ctx,user.ID);err!=nil { return err }
		if err:=q.DeletePasswordResetLink(ctx,user.ID);err!=nil { return err }
		if _,err:=q.DeleteUserMFALoginProofs(ctx,user.ID);err!=nil { return err }
		if _,err:=q.DeleteUserPendingTOTPEnrollments(ctx,user.ID);err!=nil { return err }
		if _,err:=q.RevokeOtherSessions(ctx,db.RevokeOtherSessionsParams{UserID:user.ID,CurrentID:s.ID});err!=nil { return err }
		email=user.Email
		status,message=http.StatusOK,"mfa_enabled"
		return nil
	})
	if err!=nil { if !writeMFALoginError(w,err) { authFailure(w,"activate MFA",err) }; return }
	if !active { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	if status!=http.StatusOK { writeStatus(w,status,message); return }
	raw:=make([]string,0,len(codes))
	for _,code:=range codes { raw=append(raw,code.Code) }
	w.Header().Set("Cache-Control","no-store")
	authJSON(w,status,map[string]any{"status":message,"recoveryCodes":raw})
	if err:=a.mail.Send(r.Context(),mailMessage{
		To:email,Subject:"BDSPro security alert: two-factor authentication enabled",
		Body:"Two-factor authentication was enabled on your BDSPro account. Other sessions ended. If you did not make this change, contact BDSPro support.",
	});err!=nil { log.Print("MFA activation notification delivery failed") }
}

func (a *authService) cancelTOTPEnrollment(w http.ResponseWriter,r *http.Request) {
	var req struct { Generation string `json:"generation"` }
	if !readAuthJSON(w,r,&req) { return }
	gen,ok:=enrollmentGeneration(req.Generation)
	if !ok { writeStatus(w,http.StatusBadRequest,"invalid_request"); return }
	hash,ok:=a.securityActor(w,r,"mfa_enrollment_cancel")
	if !ok { return }
	defer func(){ <-a.work }()
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		_,err:=q.DeletePendingTOTPEnrollment(ctx,db.DeletePendingTOTPEnrollmentParams{SessionID:s.ID,Generation:gen})
		return err
	})
	if err!=nil { authFailure(w,"cancel MFA enrollment",err); return }
	if !active { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	writeStatus(w,http.StatusOK,"mfa_enrollment_canceled")
}
