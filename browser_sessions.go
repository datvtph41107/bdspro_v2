package main

import (
	"context"
	"errors"
	"net/http"
	"strconv"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

type browserSessionCandidate struct {
	ID string `json:"id"`
	CreatedAt time.Time `json:"createdAt"`
	Mode string `json:"mode"`
	User struct {
		ID string `json:"id"`
		Email string `json:"email"`
		DisplayName string `json:"displayName"`
	} `json:"user"`
}

// Compatibility response envelope: at most one canonical session. The
// context cookie by itself returns no identity and grants no access.
func (a *authService) browserSessions(w http.ResponseWriter,r *http.Request) {
	name,_,ok:=a.sessionCookiePolicy()
	if !ok { writeStatus(w,503,"cookie_transport_unavailable");return }
	result:=make([]browserSessionCandidate,0,1)
	token,count:=uniqueCookie(r,name)
	hash,valid:=tokenHash(token)
	contextHash:=cookieSession(r).contextHash
	if count==1&&valid&&len(contextHash)==32 {
		ctx,cancel:=context.WithTimeout(r.Context(),a.timeout)
		defer cancel()
		row,err:=db.New(a.pool).GetBoundBrowserCandidate(ctx,db.GetBoundBrowserCandidateParams{ContextHash:contextHash,TokenHash:hash})
		if err!=nil&&!errors.Is(err,pgx.ErrNoRows) { authFailure(w,"discover browser session",err);return }
		if err==nil {
			c:=browserSessionCandidate{ID:strconv.FormatInt(row.ID,10),CreatedAt:row.CreatedAt.Time,Mode:row.SessionMode}
			c.User.ID=strconv.FormatInt(row.UserID,10)
			c.User.Email=row.Email
			c.User.DisplayName=row.DisplayName
			result=append(result,c)
		}
	}
	authJSON(w,200,map[string]any{"sessions":result})
}
