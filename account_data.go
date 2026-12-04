package main

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

func(a *authService) securityHistory(w http.ResponseWriter,r *http.Request) {
	hash,ok:=bearerHash(r);if !ok{writeStatus(w,401,"invalid_session");return}
	var data []byte
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session)error{
		var err error;data,err=q.GetOwnSecurityHistory(ctx,s.UserID);return err
	})
	if err!=nil{authFailure(w,"read security history",err);return}
	if !active{writeStatus(w,401,"invalid_session");return}
	authJSON(w, http.StatusOK, struct {
		Events json.RawMessage `json:"events"`
	}{Events: json.RawMessage(data)})
}

// A new sign-in is required, including the account's current MFA policy.
// This export is a deliberately limited IAM-data view, not a legal assertion
// that every data-subject request has been fulfilled.
func(a *authService) exportAccountData(w http.ResponseWriter,r *http.Request) {
	hash,ok:=a.securityActor(w,r,"account_export");if !ok{return};defer func(){<-a.work}()
	var data,history []byte
	var expired bool
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session)error{
		var err error
		data,err=q.GetOwnAccountExport(ctx,s.ID)
		if errors.Is(err, pgx.ErrNoRows) {
			// Distinguish an expired session from an active session that
			// needs a fresh sign-in. The export query checks both.
			_, sessionErr := q.GetActiveSession(ctx, hash)
			if errors.Is(sessionErr, pgx.ErrNoRows) {
				expired = true
				return nil
			}
			if sessionErr != nil {
				return sessionErr
			}
			return requestProblem(http.StatusForbidden, "recent_sign_in_required")
		}
		if err!=nil{return err}
		history,err=q.GetOwnSecurityHistory(ctx,s.UserID)
		return err
	})
	if err != nil { writeRequestError(w, "export account data", err); return }
	if !active || expired { writeStatus(w, http.StatusUnauthorized, "invalid_session"); return }
	authJSON(w, http.StatusOK, struct {
		Data json.RawMessage `json:"data"`
		RecentSecurityEvents json.RawMessage `json:"recentSecurityEvents"`
	}{Data: json.RawMessage(data), RecentSecurityEvents: json.RawMessage(history)})
}
