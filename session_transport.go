package main

import (
	"context"
	"errors"
	"strings"
	"net/http"
	"net/url"
	"strconv"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

const (
	sessionSelectorHeader = "X-BDSPro-Session"
	sessionTransportHeader = "X-BDSPro-Transport"
	browserSessionLimit = 8
)

type browserSessionKey struct{}
type browserSession struct {
	issue bool
	id string
	hash []byte
}

func cookieSession(r *http.Request) browserSession {
	value, _ := r.Context().Value(browserSessionKey{}).(browserSession)
	return value
}

// FRONTEND_URL is already validated in loadConfig. Only HTTPS origins and
// explicit loopback HTTP development origins may use this transport.
func (a *authService) sessionCookiePolicy() (prefix string, secure bool, ok bool) {
	u, err := url.Parse(a.frontendURL)
	if err != nil || u.Hostname() == "" { return "", false, false }
	if u.Scheme == "https" { return "__Host-bdspro-session-", true, true }
	if u.Scheme == "http" && (u.Hostname() == "localhost" || u.Hostname() == "127.0.0.1" || u.Hostname() == "::1") {
		return "bdspro-local-session-", false, true
	}
	return "", false, false
}

// Issuance is allowed only on these exact POST endpoints.
func isSessionIssuance(r *http.Request) bool {
	if r.Method != http.MethodPost {
		return false
	}
	switch r.URL.Path {
	case "/api/v1/auth/login", "/api/v1/auth/google/complete", "/api/v1/auth/mfa/complete":
		return true
	default:
		return false
	}
}

func validSessionSelector(id string) bool {
	n, err := strconv.ParseInt(id, 10, 64)
	return err == nil && n > 0 && strconv.FormatInt(n, 10) == id
}

// No ambient cookie authentication. A tab explicitly selects one credential.
// A selector is public metadata, never an authentication capability. The
// selected cookie must contain a valid opaque token, and all existing handlers
// still authorize through the token hash and active_sessions.
func (a *authService) sessionTransport(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		selectors := r.Header.Values(sessionSelectorHeader)
		transports := r.Header.Values(sessionTransportHeader)
		if len(selectors) == 0 && len(transports) == 0 {
			if r.URL.Path == "/api/v1/auth/browser-sessions" { writeStatus(w,http.StatusBadRequest,"invalid_session_transport"); return }
			if a.cookieOnly && (len(r.Header.Values("Authorization")) > 0 || isSessionIssuance(r)) {
				writeStatus(w,http.StatusBadRequest,"cookie_transport_required");return
			}
			next.ServeHTTP(w, r)
			return
		}
		prefix, _, ok := a.sessionCookiePolicy()
		if !ok { writeStatus(w,http.StatusServiceUnavailable,"cookie_transport_unavailable"); return }
		if len(selectors)>1 || len(transports)>1 || (len(selectors)>0 && len(transports)>0) || len(r.Header.Values("Authorization"))>0 {
			writeStatus(w,http.StatusBadRequest,"ambiguous_session_transport"); return
		}
		// Exact configured origin, not Host or forwarded headers. Custom headers
		// require same-origin JS (no CORS grants); unsafe methods also require
		// an explicit matching Origin. Reject opaque and cross-site origins.
		origins := r.Header.Values("Origin")
		safe := r.Method == http.MethodGet || r.Method == http.MethodHead
		if len(origins)>1 || (len(origins)==1 && origins[0]!=a.frontendURL) || (!safe && len(origins)!=1) {
			writeStatus(w,http.StatusForbidden,"invalid_request_origin"); return
		}
		if sites := r.Header.Values("Sec-Fetch-Site"); len(sites) > 1 ||
			(len(sites) == 1 && sites[0] != "" && sites[0] != "same-origin") {
			writeStatus(w,http.StatusForbidden,"invalid_request_origin"); return
		}
		if r.URL.Path == "/api/v1/auth/browser-sessions" && (len(transports)!=1 || transports[0]!="discover" || r.Method!=http.MethodGet) {
			writeStatus(w,http.StatusBadRequest,"invalid_session_transport"); return
		}
		var selected browserSession
		if len(transports)==1 {
			// Explicit, read-only discovery is not a selected-session authorization.
			if transports[0] == "discover" && r.Method == http.MethodGet && r.URL.Path == "/api/v1/auth/browser-sessions" {
				next.ServeHTTP(w,r)
				return
			}
			if transports[0] != "cookie" || !isSessionIssuance(r) {
				writeStatus(w,http.StatusBadRequest,"invalid_session_transport"); return
			}
			// Bound the number of credential cookies observed on the request.
			// Concurrent tabs may race; this is not a global account limit.
			count:=0
			for _,c:=range r.Cookies() {
				if len(c.Name)>len(prefix) && c.Name[:len(prefix)]==prefix { count++ }
			}
			if count>=browserSessionLimit {
				// Cookie metadata may be lost after a tab closes or a response
				// fails. Reclaim only credentials already invalid at the server.
				remaining,err:=a.pruneBrowserCookies(w,r,prefix)
				if err!=nil { authFailure(w,"browser cookie admission",err); return }
				if remaining>=browserSessionLimit { writeStatus(w,http.StatusConflict,"browser_session_limit"); return }
			}
			selected.issue=true
		} else {
			id:=selectors[0]
			if !validSessionSelector(id) { writeStatus(w,http.StatusBadRequest,"invalid_session_id"); return }
			var token string
			count:=0
			for _,c:=range r.Cookies() {
				if c.Name==prefix+id { token=c.Value; count++ }
			}
			hash,valid:=tokenHash(token)
			if count!=1 || !valid { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
			// A cookie token belongs to exactly the row named by its selector.
			// Use the retained row, not active_sessions, so sessionStatus can
			// still report revocation and expiry to the credential holder.
			ctx,cancel:=context.WithTimeout(r.Context(),a.timeout)
			session,err:=db.New(a.pool).GetSessionByToken(ctx,hash)
			cancel()
			if errors.Is(err,pgx.ErrNoRows) || (err==nil && strconv.FormatInt(session.ID,10)!=id) {
				http.SetCookie(w,&http.Cookie{Name:prefix+id,Path:"/",HttpOnly:true,Secure:strings.HasPrefix(prefix,"__Host-"),SameSite:http.SameSiteStrictMode,MaxAge:-1,Expires:time.Unix(1,0).UTC()})
				writeStatus(w,401,"invalid_session");return
			}
			if err!=nil {authFailure(w,"resolve session selector",err);return}
			selected.id=id
			selected.hash=hash
		}
		next.ServeHTTP(w,r.WithContext(context.WithValue(r.Context(),browserSessionKey{},selected)))
	})
}

// Same session row and same credential hash for both transports. Only cookie
// issuance omits the raw bearer from the response body.
func (a *authService) writeLoginSession(w http.ResponseWriter,r *http.Request,user userResponse,issued db.Session,token string, accountEvents ...string) {
	accountEvent := ""
	if len(accountEvents) > 0 { accountEvent = accountEvents[0] }
	a.notifyLogin(w, r, user, issued, accountEvent)
	result:=map[string]any{"user":user,"expiresAt":issued.ExpiresAt.Time,"session":sessionView(issued,true)}
	if cookieSession(r).issue {
		prefix,secure,_:=a.sessionCookiePolicy()
		c:=&http.Cookie{Name:prefix+strconv.FormatInt(issued.ID,10),Value:token,Path:"/",HttpOnly:true,Secure:secure,SameSite:http.SameSiteStrictMode}
		if issued.SessionMode=="remembered" {
			c.Expires=issued.ExpiresAt.Time.UTC()
			c.MaxAge=int(time.Until(issued.ExpiresAt.Time).Seconds())
			if c.MaxAge<1 { c.MaxAge=1 }
		}
		http.SetCookie(w,c)
		result["transport"]="cookie"
	} else {
		result["accessToken"]=token
		result["tokenType"]="Bearer"
	}
	authJSON(w,http.StatusOK,result)
}

func (a *authService) clearSelectedSessionCookie(w http.ResponseWriter,r *http.Request) {
	selected:=cookieSession(r)
	if selected.id=="" { return }
	prefix,secure,ok:=a.sessionCookiePolicy()
	if !ok { return }
	http.SetCookie(w,&http.Cookie{Name:prefix+selected.id,Value:"",Path:"/",HttpOnly:true,Secure:secure,SameSite:http.SameSiteStrictMode,MaxAge:-1,Expires:time.Unix(1,0).UTC()})
}

// Called only at the soft browser-cookie admission limit. Limit work and
// preserve every active credential, even if its UI metadata is missing.
func (a *authService) pruneBrowserCookies(w http.ResponseWriter,r *http.Request,prefix string) (int,error) {
	ctx,cancel:=context.WithTimeout(r.Context(),a.timeout)
	defer cancel()
	q:=db.New(a.pool)
	_,secure,_:=a.sessionCookiePolicy()
	remaining:=0
	checked:=0
	for _,c:=range r.Cookies() {
		if !strings.HasPrefix(c.Name,prefix) || c.Name==prefix { continue }
		// Do not perform unbounded DB work for attacker-controlled headers.
		if checked>=2*browserSessionLimit { remaining++; continue }
		checked++
		id:=strings.TrimPrefix(c.Name,prefix)
		hash,valid:=tokenHash(c.Value)
		if valid && validSessionSelector(id) {
			_,err:=q.GetActiveSession(ctx,hash)
			if err==nil {
				// A valid credential under any name is not automatically
				// discarded; malformed selectors fail separately.
				remaining++
				continue
			}
			if !errors.Is(err,pgx.ErrNoRows) { return remaining,err }
		}
		http.SetCookie(w,&http.Cookie{Name:c.Name,Value:"",Path:"/",HttpOnly:true,Secure:secure,SameSite:http.SameSiteStrictMode,MaxAge:-1,Expires:time.Unix(1,0).UTC()})
	}
	return remaining,nil
}
