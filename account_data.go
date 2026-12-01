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
	authJSON(w,200,map[string]any{"events":json.RawMessage(data)})
}

// A new sign-in is required, including the account's current MFA policy.
// This export is a deliberately limited IAM-data view, not a legal assertion
// that every data-subject request has been fulfilled.
func(a *authService) exportAccountData(w http.ResponseWriter,r *http.Request) {
	hash,ok:=a.securityActor(w,r,"account_export");if !ok{return};defer func(){<-a.work}()
	var data,history []byte
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session)error{
		var err error
		data,err=q.GetOwnAccountExport(ctx,s.ID)
		if err!=nil{return err}
		history,err=q.GetOwnSecurityHistory(ctx,s.UserID)
		return err
	})
	if errors.Is(err,pgx.ErrNoRows){writeStatus(w,403,"recent_sign_in_required");return}
	if err!=nil{authFailure(w,"export account data",err);return}
	if !active{writeStatus(w,401,"invalid_session");return}
	authJSON(w,200,map[string]any{"data":json.RawMessage(data),"recentSecurityEvents":json.RawMessage(history)})
}
