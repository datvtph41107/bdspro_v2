package main

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"errors"
	"net/http"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

func (a *authService) deletionGuard(kind,value string) []byte {
	mac:=hmac.New(sha256.New,a.key);mac.Write([]byte("account-deletion:v1\x00"+kind+"\x00"+value));return mac.Sum(nil)
}
func (a *authService) googleDeletionGuard(ctx context.Context,q *db.Queries,email,subject string)(bool,error){
	for _,key:=range [][]byte{a.deletionGuard("email",email),a.deletionGuard("google",subject)} {
		active,err:=q.AccountDeletionGuardActive(ctx,key);if err!=nil||active{return active,err}
	}
	return false,nil
}

// Permanent deletion is intentionally not an automatic cascade through team
// data. Leave memberships, transfer ownership or delete an empty team first.
// A Google-only user sets a local password through the existing recovery flow.
func (a *authService) deleteAccount(w http.ResponseWriter,r *http.Request) {
	var req struct {
		CurrentPassword string `json:"currentPassword"`
		Factor string `json:"factor"`
		Code string `json:"code"`
		ConfirmEmail string `json:"confirmEmail"`
	}
	if !readAuthJSON(w,r,&req){return}
	req.ConfirmEmail=normalizeEmail(req.ConfirmEmail)
	if req.CurrentPassword==""||len(req.CurrentPassword)>256||!validEmail(req.ConfirmEmail){writeStatus(w,400,"invalid_request");return}
	hash,ok:=a.securityActor(w,r,"delete_account");if !ok{return};defer func(){<-a.work}()
	generation,err:=a.reserveSessionMFA(r,hash,req.Factor,req.Code)
	if err!=nil{if !writeMFALoginError(w,err){authFailure(w,"delete account MFA",err)};return}
	var email string
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		u,err:=q.GetUserByID(ctx,s.UserID);if err!=nil{return err}
		if u.Email!=req.ConfirmEmail{return requestProblem(400,"confirmation_email_mismatch")}
		if !u.PasswordHash.Valid{return requestProblem(409,"password_not_set")}
		if !verifyPassword(req.CurrentPassword,u.PasswordHash.String){return requestProblem(401,"invalid_credentials")}
		// Invitations acquire this same row lock before creating a reference.
		if _,err:=q.LockUserForDeletion(ctx,u.ID);err!=nil{return err}
		count,err:=q.CountTeamResponsibilities(ctx,u.ID);if err!=nil{return err}
		if count!=0{return requestProblem(409,"leave_teams_before_deletion")}
		if err:=a.consumeSessionMFA(ctx,q,u.ID,generation,req.Factor,req.Code);err!=nil{return err}
		if err:=q.PutAccountDeletionGuard(ctx,a.deletionGuard("email",u.Email));err!=nil{return err}
		o,err:=q.GetUserOAuthAccount(ctx,db.GetUserOAuthAccountParams{UserID:u.ID,Provider:googleProvider})
		if err==nil {if err:=q.PutAccountDeletionGuard(ctx,a.deletionGuard("google",o.ProviderUserID));err!=nil{return err}} else if !errors.Is(err,pgx.ErrNoRows){return err}
		if err:=q.DeletePersonalWorkspaces(ctx,u.ID);err!=nil{return err}
		if err:=q.DeleteAccountOAuthRequests(ctx,u.ID);err!=nil{return err}
		if err:=q.DeletePasswordResetLink(ctx,u.ID);err!=nil{return err}
		if err:=q.DeleteEmailVerification(ctx,u.Email);err!=nil{return err}
		if err:=q.DeleteAccountOAuthMappings(ctx,u.ID);err!=nil{return err}
		if err:=q.DeleteAccountProfile(ctx,u.ID);err!=nil{return err}
		if len(generation)!=0 {
			n,err:=q.DeleteUserTOTPCredential(ctx,db.DeleteUserTOTPCredentialParams{UserID:u.ID,Generation:generation})
			if err!=nil{return err}
			if n!=1{return errMFAProofInvalid}
		}
		// DeleteAccountSessions explicitly removes session-bound dependents.
		if err:=q.DeleteAccountSessions(ctx,u.ID);err!=nil{return err}
		n,err:=q.DeleteCanonicalUser(ctx,u.ID);if err!=nil{return err};if n!=1{return errors.New("account deletion did not delete exactly one identity")}
		email=u.Email;return nil
	})
	if err!=nil {if !writeMFALoginError(w,err){writeRequestError(w, "delete account", err)};return}
	if !active {writeStatus(w,401,"invalid_session");return}
	a.clearSelectedSessionCookie(w,r)
	a.notifySignInChange(r.Context(),email,"Your BDSPro account was permanently deleted. If you did not request this, contact support.")
	authJSON(w, http.StatusOK, struct {
		Status string `json:"status"`
		SignInRequired bool `json:"signInRequired"`
	}{Status: "account_deleted", SignInRequired: true})
}
