package main

import (
	"context"
	"errors"
	"net/http"
	"strconv"
	"strings"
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

// Only the explicit discovery transport can reach this read. Each cookie
// is independently authenticated, and neither credentials nor authorization
// for a selected account are returned. Bound work even for crafted headers.
func (a *authService) browserSessions(w http.ResponseWriter, r *http.Request) {
	prefix, _, ok := a.sessionCookiePolicy()
	if !ok { writeStatus(w,http.StatusServiceUnavailable,"cookie_transport_unavailable"); return }
	ctx,cancel:=context.WithTimeout(r.Context(),a.timeout)
	defer cancel()
	q:=db.New(a.pool)
	cookies:=make(map[string][]string)
	for _,c:=range r.Cookies() {
		if !strings.HasPrefix(c.Name,prefix) { continue }
		id:=strings.TrimPrefix(c.Name,prefix)
		if !validSessionSelector(id) { continue }
		cookies[id]=append(cookies[id],c.Value)
	}
	if len(cookies)>2*browserSessionLimit { writeStatus(w,http.StatusBadRequest,"browser_session_limit"); return }
	result:=make([]browserSessionCandidate,0,len(cookies))
	for id,tokens:=range cookies {
		if len(tokens)!=1 { continue }
		hash,valid:=tokenHash(tokens[0])
		if !valid { continue }
		s,err:=q.GetActiveSession(ctx,hash)
		if errors.Is(err,pgx.ErrNoRows) { continue }
		if err!=nil { authFailure(w,"discover browser session",err); return }
		if strconv.FormatInt(s.ID,10)!=id { continue }
		u,err:=q.GetSessionUser(ctx,hash)
		if errors.Is(err,pgx.ErrNoRows) { continue }
		if err!=nil { authFailure(w,"discover browser session user",err); return }
		if u.ID!=s.UserID { continue }
		candidate:=browserSessionCandidate{ID:id,CreatedAt:s.CreatedAt.Time,Mode:s.SessionMode}
		candidate.User.ID=strconv.FormatInt(u.ID,10)
		candidate.User.Email=u.Email
		candidate.User.DisplayName=u.DisplayName
		result=append(result,candidate)
	}
	authJSON(w,http.StatusOK,map[string]any{"sessions":result})
}
