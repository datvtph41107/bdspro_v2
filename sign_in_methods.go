package main

import (
	"context"
	"errors"
	"log"
	"net/http"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

// A single read gives a consistent snapshot of the methods and session.
// Provider subject, tokens and password hashes are never returned.
func (a *authService) signInMethods(w http.ResponseWriter, r *http.Request) {
	hash, ok := bearerHash(r)
	if !ok {
		writeStatus(w, http.StatusUnauthorized, "invalid_session")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), a.timeout)
	defer cancel()
	methods, err := db.New(a.pool).GetSignInMethods(ctx, hash)
	if errors.Is(err, pgx.ErrNoRows) {
		writeStatus(w, http.StatusUnauthorized, "invalid_session")
		return
	}
	if err != nil {
		authFailure(w, "sign-in methods", err)
		return
	}
	authJSON(w, http.StatusOK, map[string]any{
		"password": map[string]bool{"configured": methods.HasPassword},
		"google": map[string]bool{"connected": methods.GoogleConnected, "available": a.google.ClientID != ""},
		"canUnlinkGoogle": methods.HasPassword && methods.GoogleConnected,
	})
}

// Unlink changes only the local identity mapping. The provider lock must be
// acquired before the email lock, exactly as in Google login and linking.
// The discovery reads below are hints, not authorization for the deletion.
func (a *authService) unlinkGoogle(w http.ResponseWriter, r *http.Request) {
	var req struct {
		ReauthToken string `json:"reauthToken"`
	}
	if !readAuthJSON(w, r, &req) { return }
	proofHash, ok := tokenHash(req.ReauthToken)
	if !ok {
		writeStatus(w, http.StatusBadRequest, "invalid_request")
		return
	}
	hash, ok := a.securityActor(w, r, "unlink_google")
	if !ok { return }
	defer func(){ <-a.work }()

	ctx, cancel := context.WithTimeout(r.Context(), a.timeout)
	q := db.New(a.pool)
	user, err := q.GetSessionUser(ctx, hash)
	if err != nil {
		cancel()
		if errors.Is(err, pgx.ErrNoRows) { writeStatus(w, http.StatusUnauthorized, "invalid_session"); return }
		authFailure(w, "unlink actor", err)
		return
	}
	mapping, err := q.GetUserOAuthAccount(ctx, db.GetUserOAuthAccountParams{UserID: user.ID, Provider: googleProvider})
	cancel()
	if errors.Is(err, pgx.ErrNoRows) {
		writeStatus(w, http.StatusConflict, "google_not_linked")
		return
	}
	if err != nil {
		authFailure(w, "unlink discovery", err)
		return
	}

	status, message := http.StatusBadRequest, "invalid_or_expired_reauth_proof"
	var email string
	err = a.googleTx(r.Context(), mapping.ProviderUserID, func(ctx context.Context, q *db.Queries) error {
		if err := q.LockIdentity(ctx, "email:"+user.Email); err != nil { return err }
		// Re-read after both locks. Email change revokes sessions; mapping
		// replacement may have changed either ID or subject while waiting.
		s, err := q.GetActiveSession(ctx, hash)
		if errors.Is(err, pgx.ErrNoRows) { status,message = http.StatusUnauthorized,"invalid_session"; return nil }
		if err != nil { return err }
		current, err := q.GetUserByID(ctx, s.UserID)
		if err != nil { return err }
		if current.ID != user.ID || current.Email != user.Email {
			status,message = http.StatusUnauthorized,"invalid_session"
			return nil
		}
		linked, err := q.GetUserOAuthAccount(ctx, db.GetUserOAuthAccountParams{UserID:current.ID,Provider:googleProvider})
		if errors.Is(err,pgx.ErrNoRows) { status,message = http.StatusConflict,"google_not_linked"; return nil }
		if err != nil { return err }
		if linked.ID != mapping.ID || linked.ProviderUserID != mapping.ProviderUserID {
			status,message = http.StatusConflict,"identity_changed_retry"
			return nil
		}
		if !current.PasswordHash.Valid {
			status,message = http.StatusConflict,"last_sign_in_method"
			return nil
		}
		n,err := q.ConsumeReauthenticationProof(ctx,db.ConsumeReauthenticationProofParams{
			SessionID:s.ID,Purpose:unlinkGooglePurpose,TokenHash:proofHash,
		})
		if err != nil || n == 0 { return err }
		n,err = q.DeleteGoogleAccountWithPassword(ctx,db.DeleteGoogleAccountWithPasswordParams{
			ID:linked.ID,UserID:current.ID,ProviderUserID:linked.ProviderUserID,
		})
		if err != nil { return err }
		if n != 1 { return errors.New("unlink lost expected identity mapping") }
		if err := q.DisableGoogleAutoLink(ctx,current.ID); err != nil { return err }
		if err := invalidateSignInChange(ctx,q,current.ID,"google_unlinked"); err != nil { return err }
		email=current.Email
		status,message=http.StatusOK,"google_unlinked"
		return nil
	})
	if err != nil { authFailure(w,"unlink google",err); return }
	if status != http.StatusOK { writeStatus(w,status,message); return }
	a.notifySignInChange(r.Context(),email,"Google sign-in was disconnected from your BDSPro account.")
	a.clearSelectedSessionCookie(w,r)
	authJSON(w,http.StatusOK,map[string]any{"status":message,"signInRequired":true,"googleConsentRevoked":false})
}

// Called inside the identity transaction only on an actual mapping change.
// Password/recovery and email-change proofs issued before the change are no
// longer usable. Revoked sessions also invalidate pending Google link callbacks.
func invalidateSignInChange(ctx context.Context, q *db.Queries, userID int64, reason string) error {
	if err := q.DeletePasswordResetLink(ctx,userID); err != nil { return err }
	if err := q.DeleteUserReauthenticationProofs(ctx,userID); err != nil { return err }
	if _,err := q.DeleteUserMFALoginProofs(ctx,userID); err != nil { return err }
	if _,err := q.DeleteUserPendingTOTPEnrollments(ctx,userID); err != nil { return err }
	if err := q.DeleteUserEmailChangeRequests(ctx,userID); err != nil { return err }
	_,err := q.RevokeUserSessions(ctx,db.RevokeUserSessionsParams{UserID:userID,Reason:reason})
	return err
}

func (a *authService) notifySignInChange(ctx context.Context,email,description string) {
	if err := a.mail.Send(ctx,mailMessage{
		To:email,Subject:"BDSPro security alert: sign-in methods updated",
		Body:description+" All previous BDSPro sessions ended. If this was not you, recover your account and contact BDSPro support.",
	}); err != nil { log.Print("sign-in method notification delivery failed") }
}
