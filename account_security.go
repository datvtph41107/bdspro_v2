package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"strconv"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

const (
	changePasswordPurpose = "change_password"
	changeEmailPurpose = "change_email"
	unlinkGooglePurpose = "unlink_google"
	reauthenticationTTL = 5 * time.Minute
)

// Rate limits are scoped to the authenticated user, not an email supplied
// by the caller. sessionTx revalidates the same credential under the email lock.
func (a *authService) securityActor(w http.ResponseWriter, r *http.Request, operation string) ([]byte, bool) {
	hash, ok := bearerHash(r)
	if !ok {
		writeStatus(w, http.StatusUnauthorized, "invalid_session")
		return nil, false
	}
	ctx, cancel := context.WithTimeout(r.Context(), a.timeout)
	defer cancel()
	user, err := db.New(a.pool).GetSessionUser(ctx, hash)
	if errors.Is(err, pgx.ErrNoRows) {
		writeStatus(w, http.StatusUnauthorized, "invalid_session")
		return nil, false
	}
	if err != nil {
		authFailure(w, "security actor", err)
		return nil, false
	}
	if !a.allow(w, r, operation, strconv.FormatInt(user.ID, 10), 10) || !a.acquire(w) {
		return nil, false
	}
	return hash, true
}

// Only explicitly implemented purposes are accepted. This endpoint does not
// grant a general "recently authenticated" flag to unrelated operations.
func (a *authService) reauthenticate(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Purpose string `json:"purpose"`
		CurrentPassword string `json:"currentPassword"`
		Factor string `json:"factor"`
		Code string `json:"code"`
	}
	if !readAuthJSON(w,r,&req) { return }
	if (req.Purpose != changePasswordPurpose && req.Purpose != changeEmailPurpose && req.Purpose != unlinkGooglePurpose) || req.CurrentPassword == "" || len(req.CurrentPassword)>256 {
		writeStatus(w,http.StatusBadRequest,"invalid_request")
		return
	}
	hash,ok:=a.securityActor(w,r,"reauthenticate")
	if !ok { return }
	defer func(){ <-a.work }()
	generation,err:=a.reserveSessionMFA(r,hash,req.Factor,req.Code)
	if err!=nil { if !writeMFALoginError(w,err) { authFailure(w,"reserve reauth MFA",err) }; return }
	token,err:=newToken()
	if err!=nil { authFailure(w,"reauthentication token",err); return }
	proofHash,_:=tokenHash(token)
	status,message:=http.StatusUnauthorized,"invalid_credentials"
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		user,err:=q.GetUserByID(ctx,s.UserID)
		if err!=nil { return err }
		if !user.PasswordHash.Valid {
			status,message=http.StatusConflict,"password_not_set"
			return nil
		}
		if !verifyPassword(req.CurrentPassword,user.PasswordHash.String) { return nil }
		if err:=a.consumeSessionMFA(ctx,q,user.ID,generation,req.Factor,req.Code);err!=nil { return err }
		n,err:=q.IssueReauthenticationProof(ctx,db.IssueReauthenticationProofParams{
			SessionID:s.ID, Purpose:req.Purpose, TokenHash:proofHash,
			ExpiresAt:dbTime(time.Now().Add(reauthenticationTTL)),
		})
		if err!=nil { return err }
		if n!=1 { return errMFAProofInvalid }
		status,message=http.StatusOK,"reauthenticated"
		return nil
	})
	if err!=nil { if !writeMFALoginError(w,err) { authFailure(w,"reauthenticate",err) }; return }
	if !active { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	if status!=http.StatusOK { writeStatus(w,status,message); return }
	authJSON(w,status,map[string]any{"status":message,"reauthToken":token,"expiresIn":int(reauthenticationTTL/time.Second)})
}

// Current session always ends after a password change. Retaining other
// sessions requires an explicit false value; a missing checkbox is invalid.
func (a *authService) changePassword(w http.ResponseWriter,r *http.Request) {
	var req struct {
		ReauthToken string `json:"reauthToken"`
		NewPassword string `json:"newPassword"`
		SignOutOthers *bool `json:"signOutOthers"`
	}
	if !readAuthJSON(w,r,&req) { return }
	proofHash,ok:=tokenHash(req.ReauthToken)
	if !ok || req.SignOutOthers==nil {
		writeStatus(w,http.StatusBadRequest,"invalid_request")
		return
	}
	if !validPassword(req.NewPassword) {
		writeStatus(w,http.StatusBadRequest,"invalid_new_password")
		return
	}
	hash,ok:=a.securityActor(w,r,"change_password")
	if !ok { return }
	defer func(){ <-a.work }()
	if a.passwordBlocked(req.NewPassword,"","") { writeStatus(w,400,"password_blocked"); return }
	password,err:=hashPassword(req.NewPassword)
	if err!=nil { authFailure(w,"hash change password",err); return }
	changed:=false
	var email string
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		user,err:=q.GetUserByID(ctx,s.UserID)
		if err!=nil { return err }
		if !user.PasswordHash.Valid { return nil }
		if a.passwordBlocked(req.NewPassword,user.Email,user.Username.String) { return requestProblem(http.StatusBadRequest, "password_blocked") }
		n,err:=q.ConsumeReauthenticationProof(ctx,db.ConsumeReauthenticationProofParams{
			SessionID:s.ID,Purpose:changePasswordPurpose,TokenHash:proofHash,
		})
		if err != nil || n == 0 { return err }
		if n != 1 { return errors.New("unexpected reauthentication proof count") }
		if err:=q.UpdateUserPassword(ctx,db.UpdateUserPasswordParams{
			ID:user.ID,PasswordHash:pgtype.Text{String:password,Valid:true},
		});err!=nil { return err }
		if err := invalidateAccountProofs(ctx, q, user.ID); err != nil {
			return err
		}
		if *req.SignOutOthers {
			_,err=q.RevokeUserSessions(ctx,db.RevokeUserSessionsParams{UserID:user.ID,Reason:"password_changed"})
		} else {
			_,err=q.RevokeSessionByID(ctx,db.RevokeSessionByIDParams{ID:s.ID,UserID:user.ID,Reason:"password_changed"})
		}
		if err!=nil { return err }
		email=user.Email
		changed=true
		return nil
	})
	if err!=nil { writeRequestError(w, "change password", err); return }
	if !active { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	if !changed { writeStatus(w,http.StatusBadRequest,"invalid_or_expired_reauth_proof"); return }
	a.notifyPasswordChanged(r.Context(),email)
	a.clearSelectedSessionCookie(w,r)
	authJSON(w,http.StatusOK,map[string]any{"status":"password_changed","signInRequired":true})
}

// Session-bound proofs must not outlive either session deadline.
func sessionProofDeadline(s db.Session, ttl time.Duration) time.Time {
	deadline := time.Now().Add(ttl)
	if s.ExpiresAt.Time.Before(deadline) {
		deadline = s.ExpiresAt.Time
	}
	if s.IdleExpiresAt.Time.Before(deadline) {
		deadline = s.IdleExpiresAt.Time
	}
	return deadline
}

// Invalidate outstanding proofs inside the credential-change transaction.
// Session revocation stays with the caller: password change can retain other sessions.
func invalidateAccountProofs(ctx context.Context, q *db.Queries, userID int64) error {
	if err := q.DeletePasswordResetLink(ctx, userID); err != nil {
		return err
	}
	if err := q.DeleteUserReauthenticationProofs(ctx, userID); err != nil {
		return err
	}
	if _, err := q.DeleteUserMFALoginProofs(ctx, userID); err != nil {
		return err
	}
	if _, err := q.DeleteUserPendingTOTPEnrollments(ctx, userID); err != nil {
		return err
	}
	return q.DeleteUserEmailChangeRequests(ctx, userID)
}

// SMTP is outside the transaction. A delivery failure cannot undo a committed
// credential change. No password, proof, reset link or bearer in the notice.
func (a *authService) notifyPasswordChanged(ctx context.Context,email string) {
	if err:=a.mail.Send(ctx,renderMail(ctx,"password_changed",email,mailTemplateData{}));err!=nil { log.Print("password change notification delivery failed") }
}
