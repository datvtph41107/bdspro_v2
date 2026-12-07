package main

import (
	"context"
	"encoding/hex"
	"errors"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

const (
	sessionSelectorHeader = "X-BDSPro-Session"
	sessionTransportHeader = "X-BDSPro-Transport"
	browserContextLifetime = 180 * 24 * time.Hour
)

type browserSessionKey struct{}
type browserSession struct {
	issue bool
	id string
	hash []byte
	contextHash []byte
	contextToken string
}

func cookieSession(r *http.Request) browserSession {
	value, _ := r.Context().Value(browserSessionKey{}).(browserSession)
	return value
}

func (a *authService) sessionCookiePolicy() (name string, secure bool, ok bool) {
	u, err := url.Parse(a.frontendURL)
	if err != nil || u.Hostname() == "" { return "", false, false }
	if u.Scheme == "https" { return "__Host-bdspro-session", true, true }
	if u.Scheme == "http" && (u.Hostname() == "localhost" || u.Hostname() == "127.0.0.1" || u.Hostname() == "::1") {
		return "bdspro-local-session", false, true
	}
	return "", false, false
}

func browserContextName(secure bool) string {
	if secure { return "__Host-bdspro-context" }
	return "bdspro-local-context"
}

// Duplicate cookie names are ambiguous. Never select one by ordering.
func uniqueCookie(r *http.Request,name string) (token string,count int) {
	for _,c:=range r.Cookies() { if c.Name==name { token=c.Value;count++ } }
	return
}
func writeBrowserContext(w http.ResponseWriter, secure bool, token string) {
	http.SetCookie(w,&http.Cookie{Name:browserContextName(secure),Value:token,Path:"/",HttpOnly:true,Secure:secure,
		SameSite:http.SameSiteStrictMode,MaxAge:int(browserContextLifetime.Seconds()),Expires:time.Now().Add(browserContextLifetime).UTC()})
}

func isSessionIssuance(r *http.Request) bool {
	if r.Method != http.MethodPost { return false }
	switch r.URL.Path {
	case "/api/v1/auth/login", "/api/v1/auth/google/complete", "/api/v1/auth/mfa/complete": return true
	default: return false
	}
}
func validSessionSelector(id string) bool {
	n, err := strconv.ParseInt(id, 10, 64)
	return err == nil && n > 0 && strconv.FormatInt(n, 10) == id
}

// One fixed credential cookie. The header is an expected-session assertion,
// not a selector. Old per-session cookie names are never accepted here.
func (a *authService) sessionTransport(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		selectors:=r.Header.Values(sessionSelectorHeader)
		transports:=r.Header.Values(sessionTransportHeader)
		if len(selectors)==0 && len(transports)==0 {
			if r.URL.Path=="/api/v1/auth/browser-sessions" { writeStatus(w,400,"invalid_session_transport");return }
			if a.cookieOnly && (len(r.Header.Values("Authorization"))>0 || isSessionIssuance(r)) { writeStatus(w,400,"cookie_transport_required");return }
			next.ServeHTTP(w,r);return
		}
		name,secure,ok:=a.sessionCookiePolicy()
		if !ok { writeStatus(w,503,"cookie_transport_unavailable");return }
		if len(selectors)>1 || len(transports)>1 || (len(selectors)>0&&len(transports)>0) || len(r.Header.Values("Authorization"))>0 {
			writeStatus(w,400,"ambiguous_session_transport");return
		}
		origins:=r.Header.Values("Origin")
		safe:=r.Method==http.MethodGet||r.Method==http.MethodHead
		if len(origins)>1 || (len(origins)==1&&origins[0]!=a.frontendURL) || (!safe&&len(origins)!=1) {
			writeStatus(w,403,"invalid_request_origin");return
		}
		if sites:=r.Header.Values("Sec-Fetch-Site");len(sites)>1||(len(sites)==1&&sites[0]!=""&&sites[0]!="same-origin") {
			writeStatus(w,403,"invalid_request_origin");return
		}
		discovery:=len(transports)==1&&transports[0]=="discover"&&r.Method==http.MethodGet&&r.URL.Path=="/api/v1/auth/browser-sessions"
		if r.URL.Path=="/api/v1/auth/browser-sessions"&&!discovery { writeStatus(w,400,"invalid_session_transport");return }
		contextToken,contextCount:=uniqueCookie(r,browserContextName(secure))
		contextHash,validContext:=tokenHash(contextToken)
		if discovery {
			// Cutover: remove old per-session cookie names only. They are
			// never accepted by the new transport. Bound response work.
			removed:=0
			for _,c:=range r.Cookies() {
				if removed>=16 {break}
				if strings.HasPrefix(c.Name,name+"-")&&validSessionSelector(strings.TrimPrefix(c.Name,name+"-")) {
					http.SetCookie(w,&http.Cookie{Name:c.Name,Path:"/",HttpOnly:true,Secure:secure,SameSite:http.SameSiteStrictMode,MaxAge:-1,Expires:time.Unix(1,0).UTC()})
					removed++
				}
			}
			// Establish a context before issuance; this is not login. Web
			// Locks coordinate the first handshake in cooperating tabs.
			if contextCount==0 {
				var err error
				contextToken,err=newToken()
				if err!=nil { authFailure(w,"browser context",err);return }
				writeBrowserContext(w,secure,contextToken)
				authJSON(w,200,map[string]any{"sessions":[]any{}});return
			}
			if contextCount!=1||!validContext { writeStatus(w,400,"invalid_browser_context");return }
			next.ServeHTTP(w,r.WithContext(context.WithValue(r.Context(),browserSessionKey{},browserSession{contextHash:contextHash})));return
		}
		if len(transports)==1 {
			if transports[0]!="cookie"||!isSessionIssuance(r) { writeStatus(w,400,"invalid_session_transport");return }
			if contextCount!=1||!validContext { writeStatus(w,409,"browser_context_required");return }
			selected:=browserSession{issue:true,contextHash:contextHash,contextToken:contextToken}
			next.ServeHTTP(w,r.WithContext(context.WithValue(r.Context(),browserSessionKey{},selected)));return
		}
		id:=selectors[0]
		if !validSessionSelector(id) { writeStatus(w,400,"invalid_session_id");return }
		token,count:=uniqueCookie(r,name)
		hash,valid:=tokenHash(token)
		if contextCount!=1||!validContext||count!=1||!valid { writeStatus(w,401,"invalid_session");return }
		ctx,cancel:=context.WithTimeout(r.Context(),a.timeout)
		s,err:=db.New(a.pool).GetBoundBrowserSession(ctx,db.GetBoundBrowserSessionParams{ContextHash:contextHash,TokenHash:hash})
		cancel()
		if errors.Is(err,pgx.ErrNoRows)||(err==nil&&strconv.FormatInt(s.ID,10)!=id) {
			// Never clear a shared fixed-name cookie from a stale read:
			// a newer login response may already have replaced it.
			writeStatus(w,401,"invalid_session");return
		}
		if err!=nil { authFailure(w,"resolve browser session",err);return }
		selected:=browserSession{id:id,hash:hash,contextHash:contextHash}
		next.ServeHTTP(w,r.WithContext(context.WithValue(r.Context(),browserSessionKey{},selected)))
	})
}

func (a *authService) writeLoginSession(w http.ResponseWriter,r *http.Request,user userResponse,issued db.Session,token string,accountEvents ...string) {
	accountEvent:=""
	if len(accountEvents)>0 { accountEvent=accountEvents[0] }
	a.notifyLogin(w,r,user,issued,accountEvent)
	result:=map[string]any{"user":user,"expiresAt":issued.ExpiresAt.Time,"session":sessionView(issued,true)}
	if browser:=cookieSession(r);browser.issue {
		name,secure,_:=a.sessionCookiePolicy()
		c:=&http.Cookie{Name:name,Value:token,Path:"/",HttpOnly:true,Secure:secure,SameSite:http.SameSiteStrictMode}
		if issued.SessionMode=="remembered" {
			c.Expires=issued.ExpiresAt.Time.UTC()
			c.MaxAge=int(time.Until(issued.ExpiresAt.Time).Seconds())
			if c.MaxAge<1 { c.MaxAge=1 }
		}
		// Renew the same context identifier, not a new context.
		writeBrowserContext(w,secure,browser.contextToken)
		http.SetCookie(w,c)
		result["transport"]="cookie"
	} else {
		result["accessToken"]=token
		result["tokenType"]="Bearer"
	}
	authJSON(w,200,result)
}

// Identity transactions acquire this after their identity/provider locks.
// A switch and an admitted private mutation cannot interleave after the
// authoritative session recheck. Legacy bearer-only test clients have no context.
func lockBrowserContext(ctx context.Context,q *db.Queries,r *http.Request) error {
	hash:=cookieSession(r).contextHash
	if len(hash)==0 { return nil }
	if len(hash)!=32 { return errors.New("invalid browser context hash") }
	return q.LockIdentity(ctx,"browser-context:"+hex.EncodeToString(hash))
}
