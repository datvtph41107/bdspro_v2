package main

import (
	"context"
	"crypto/hmac"
	"encoding/hex"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

// The User-Agent is untrusted display metadata, never a device identifier.
func sessionUserAgent(r *http.Request) string {
	agent := strings.Map(func(ch rune) rune {
		if unicode.IsControl(ch) || ch == 0 { return -1 }
		return ch
	}, r.UserAgent())
	runes := []rune(agent)
	if len(runes) > 256 { agent = string(runes[:256]) }
	return agent
}

// Both authentication paths use this single issuance operation. PostgreSQL
// owns issued/idle/absolute timestamps; only a boolean request selects policy.
func issueSession(ctx context.Context, q *db.Queries, r *http.Request, userID int64, hash []byte, method string, staySignedIn bool, factors ...string) (db.Session, error) {
	factor := "none"
	if len(factors)>0 { factor=factors[0] }
	if factor!="none" && factor!="totp" && factor!="recovery" { return db.Session{},errors.New("invalid session factor evidence") }
	mode := "short"
	if staySignedIn { mode = "remembered" }
	// The random hash is a second namespace, always acquired after identity.
	if len(hash) != 32 { return db.Session{}, errors.New("invalid session token hash") }
	if err := q.LockIdentity(ctx, "session-token:"+hex.EncodeToString(hash)); err != nil { return db.Session{}, err }
	if _, err := q.GetSessionByToken(ctx, hash); err == nil {
		return db.Session{}, errors.New("session token collision")
	} else if !errors.Is(err, pgx.ErrNoRows) { return db.Session{}, err }
	// All cookie issuance paths already execute inside an identity transaction.
	// Serialize the established browser context across accounts, not just email.
	browser := cookieSession(r)
	if browser.issue {
		if len(browser.contextHash) != 32 { return db.Session{}, errors.New("missing browser context") }
		if err := lockBrowserContext(ctx,q,r); err != nil { return db.Session{}, err }
		prior, err := q.GetBrowserContextSession(ctx, browser.contextHash)
		if err != nil && !errors.Is(err,pgx.ErrNoRows) { return db.Session{}, err }
		if err == nil {
			if _,err := q.RevokeSessionByID(ctx,db.RevokeSessionByIDParams{ID:prior.ID,UserID:prior.UserID,Reason:"browser_session_replaced"});err!=nil{return db.Session{},err}
		}
	}
	s, err := q.CreateSession(ctx, db.CreateSessionParams{
		UserID: userID, TokenHash: hash, SessionMode: mode,
		AuthMethod: method, UserAgent: sessionUserAgent(r), SecondFactor:factor,
	})
	if err != nil { return db.Session{}, err }
	if browser.issue {
		if err := q.BindBrowserContext(ctx,db.BindBrowserContextParams{ContextHash:browser.contextHash,SessionID:s.ID});err!=nil{return db.Session{},err}
	}
	if err := q.RecordSecurityEvent(ctx, db.RecordSecurityEventParams{UserID:userID, Event:"authentication.succeeded"}); err != nil { return db.Session{}, err }
	return s, nil
}

type sessionResponse struct {
	ID int64 `json:"id,string"`
	AuthMethod string `json:"authMethod"`
	SecondFactor string `json:"secondFactor"`
	IdleTimeoutSeconds int32 `json:"idleTimeoutSeconds"`
	Mode string `json:"mode"`
	UserAgent string `json:"userAgent"`
	Current bool `json:"current"`
	CreatedAt time.Time `json:"createdAt"`
	AuthenticatedAt time.Time `json:"authenticatedAt"`
	LastSeenAt time.Time `json:"lastSeenAt"`
	IdleExpiresAt time.Time `json:"idleExpiresAt"`
	ExpiresAt time.Time `json:"expiresAt"`
}

func sessionView(s db.Session, current bool) sessionResponse {
	return sessionResponse{
		ID: s.ID, AuthMethod: s.AuthMethod, SecondFactor:s.SecondFactor, IdleTimeoutSeconds:s.IdleTimeoutSeconds, Mode: s.SessionMode, UserAgent: s.UserAgent, Current: current,
		CreatedAt: s.CreatedAt.Time, AuthenticatedAt: s.AuthenticatedAt.Time,
		LastSeenAt: s.LastSeenAt.Time, IdleExpiresAt: s.IdleExpiresAt.Time, ExpiresAt: s.ExpiresAt.Time,
	}
}

// Diagnostic reason is not an authorization decision. GetActiveSession checks
// the session validity predicate; only the old credential holder gets its reason.
func (a *authService) sessionStatus(w http.ResponseWriter, r *http.Request) {
	hash, ok := bearerHash(r)
	if !ok { writeStatus(w, http.StatusUnauthorized, "invalid_session"); return }
	ctx, cancel := context.WithTimeout(r.Context(), a.timeout)
	defer cancel()
	q := db.New(a.pool)
	s, err := q.GetActiveSession(ctx, hash)
	if err == nil {
		authJSON(w, http.StatusOK, map[string]any{"status":"active","session":sessionView(s,true)})
		return
	}
	if !errors.Is(err, pgx.ErrNoRows) { authFailure(w,"session status",err); return }
	s, err = q.GetSessionByToken(ctx,hash)
	if err != nil && !errors.Is(err,pgx.ErrNoRows) { authFailure(w,"session reason",err); return }
	reason := "unknown_or_invalid"
	if err == nil {
		now := time.Now()
		switch {
		case s.RevokedAt.Valid: reason = s.RevokeReason
		case !now.Before(s.ExpiresAt.Time): reason = "absolute_timeout"
		case !now.Before(s.IdleExpiresAt.Time): reason = "idle_timeout"
		}
	}
	authJSON(w,http.StatusUnauthorized,map[string]string{"status":"invalid_session","reason":reason})
}

func (a *authService) listSessions(w http.ResponseWriter, r *http.Request) {
	hash, ok := bearerHash(r)
	if !ok { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	ctx,cancel := context.WithTimeout(r.Context(),a.timeout)
	defer cancel()
	q := db.New(a.pool)
	current,err := q.GetActiveSession(ctx,hash)
	if errors.Is(err,pgx.ErrNoRows) { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	if err != nil { authFailure(w,"list sessions identity",err); return }
	sessions,err := q.ListActiveSessions(ctx,current.UserID)
	if err != nil { authFailure(w,"list sessions",err); return }
	result := make([]sessionResponse, 0, len(sessions))
	foundCurrent := false
	for _, s := range sessions {
		isCurrent := s.ID == current.ID && hmac.Equal(s.TokenHash, hash)
		foundCurrent = foundCurrent || isCurrent
		result = append(result, sessionView(s, isCurrent))
	}
	// The second statement can observe a revocation or expiry after the
	// initial credential lookup. Do not return another account's session
	// metadata under a credential missing from the active list snapshot.
	if !foundCurrent {
		writeStatus(w, http.StatusUnauthorized, "invalid_session")
		return
	}
	authJSON(w, http.StatusOK, struct {
		Sessions []sessionResponse `json:"sessions"`
	}{Sessions: result})
}

// All session mutations acquire the same email lock as login, password reset,
// Google linking and profile writes. Recheck the credential after the lock.
// Never keep this lock while talking to an external service.
func (a *authService) sessionTx(r *http.Request, hash []byte, fn func(context.Context,*db.Queries,db.Session) error) (bool,error) {
	ctx,cancel := context.WithTimeout(r.Context(),a.timeout)
	user,err := db.New(a.pool).GetSessionUser(ctx,hash)
	cancel()
	if errors.Is(err,pgx.ErrNoRows) { return false,nil }
	if err != nil { return false,err }
	active := false
	err = a.emailTx(r.Context(),user.Email,func(ctx context.Context,tx pgx.Tx) error {
		q := db.New(tx)
		if err:=lockBrowserContext(ctx,q,r);err!=nil{return err}
		s,err := q.GetActiveSession(ctx,hash)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err != nil { return err }
		if s.UserID != user.ID { return nil }
		if err := fn(ctx,q,s); err != nil { return err }
		active=true
		return nil
	})
	if err != nil {
		return false, err
	}
	return active, nil
}

func (a *authService) logout(w http.ResponseWriter, r *http.Request) {
	hash,ok := bearerHash(r)
	if !ok { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	// Idempotent for a syntactically valid bearer, including already-ended sessions.
	_,err := a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		_,err := q.RevokeSessionByID(ctx,db.RevokeSessionByIDParams{ID:s.ID,UserID:s.UserID,Reason:"logout"})
		return err
	})
	if err != nil { authFailure(w,"logout",err); return }
	writeStatus(w,http.StatusOK,"logged_out")
}

func (a *authService) sessionActivity(w http.ResponseWriter,r *http.Request) {
	hash,ok := bearerHash(r)
	if !ok { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	active,err := a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		return q.TouchSession(ctx,s.ID)
	})
	if err != nil { authFailure(w,"session activity",err); return }
	if !active { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	writeStatus(w,http.StatusOK,"activity_recorded")
}

func (a *authService) revokeSession(w http.ResponseWriter,r *http.Request) {
	hash,ok := bearerHash(r)
	if !ok { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	value := r.PathValue("id")
	if !validSessionSelector(value) {
		writeStatus(w, http.StatusBadRequest, "invalid_session_id")
		return
	}
	id, _ := strconv.ParseInt(value, 10, 64)
	var count int64
	active,err := a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		reason := "revoked_by_user"
		if s.ID == id { reason = "logout" }
		var err error
		count,err=q.RevokeSessionByID(ctx,db.RevokeSessionByIDParams{ID:id,UserID:s.UserID,Reason:reason})
		return err
	})
	if err != nil { authFailure(w,"revoke session",err); return }
	if !active { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	if count == 0 { writeStatus(w,http.StatusNotFound,"session_not_found"); return }
	writeStatus(w,http.StatusOK,"session_revoked")
}

func (a *authService) revokeOthers(w http.ResponseWriter,r *http.Request) {
	a.revokeSessions(w,r,false)
}

func (a *authService) revokeAll(w http.ResponseWriter,r *http.Request) {
	a.revokeSessions(w,r,true)
}

func (a *authService) revokeSessions(w http.ResponseWriter,r *http.Request,all bool) {
	hash,ok := bearerHash(r)
	if !ok { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	var count int64
	active,err := a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		var err error
		if all {
			count,err=q.RevokeUserSessions(ctx,db.RevokeUserSessionsParams{UserID:s.UserID,Reason:"logout_all"})
		} else {
			count,err=q.RevokeOtherSessions(ctx,db.RevokeOtherSessionsParams{UserID:s.UserID,CurrentID:s.ID})
		}
		return err
	})
	if err != nil { authFailure(w,"revoke sessions",err); return }
	if !active { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	authJSON(w,http.StatusOK,map[string]any{"status":"sessions_revoked","count":count})
}
