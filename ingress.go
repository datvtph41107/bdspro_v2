package main

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"log"
	"net"
	"net/http"
	"net/url"
	"strings"
	"time"
)

type responseStatus struct { http.ResponseWriter; status int }
func (w *responseStatus) WriteHeader(status int) {
	if w.status != 0 {
		return
	}
	// Informational responses (except protocol switching) are not final.
	if status >= 100 && status < 200 && status != http.StatusSwitchingProtocols {
		w.ResponseWriter.WriteHeader(status)
		return
	}
	w.ResponseWriter.WriteHeader(status)
	w.status = status
}
func (w *responseStatus) Write(p []byte) (int,error) {
	if w.status==0 { w.WriteHeader(http.StatusOK) }
	return w.ResponseWriter.Write(p)
}
func (w *responseStatus) Unwrap() http.ResponseWriter { return w.ResponseWriter }

// Share the matched pattern across request copies created by middleware.
type matchedRouteKey struct{}

func captureMatchedRoute(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if route, ok := r.Context().Value(matchedRouteKey{}).(*string); ok {
			defer func() { *route = r.Pattern }()
		}
		next.ServeHTTP(w, r)
	})
}

// One explicitly trusted same-host proxy. It must overwrite, not append,
// forwarding headers. Local mode ignores forwarded client IP entirely.
func ingress(cfg config,next http.Handler) http.Handler {
	origin,_:=url.Parse(cfg.FrontendURL)
	return http.HandlerFunc(func(w http.ResponseWriter,r *http.Request){
		var id [16]byte
		_,_=rand.Read(id[:])
		requestID:=hex.EncodeToString(id[:])
		w.Header().Set("X-Request-ID",requestID)
		w.Header().Set("X-Content-Type-Options","nosniff")
		w.Header().Set("Referrer-Policy","no-referrer")
		w.Header().Set("X-Frame-Options","DENY")
		sw:=&responseStatus{ResponseWriter:w}
		started:=time.Now()
		var matchedRoute string
		r = r.WithContext(context.WithValue(r.Context(), matchedRouteKey{}, &matchedRoute))
		defer func(){
			// Preserve net/http's abort semantics on panic, without logging a
			// potentially sensitive panic value or reporting a false success.
			failure := recover()
			status := sw.status
			if status == 0 && failure == nil {
				status = http.StatusOK
			}
			// Log matched route, not raw URL/query/body/headers or tokens.
			route := matchedRoute
			if route == "" {
				route = "unmatched"
			}
			log.Printf("http request_id=%s method=%s route=%q status=%d aborted=%t duration_ms=%d",
				requestID, r.Method, route, status, failure != nil, time.Since(started).Milliseconds())
			if failure != nil {
				if failure != http.ErrAbortHandler {
					log.Printf("http request_id=%s handler_panic_type=%T", requestID, failure)
				}
				panic(http.ErrAbortHandler)
			}
			if status==401||status==403||status==429 {
				log.Printf("security event=request_rejected request_id=%s route=%q status=%d",requestID,route,status)
			}
		}()
		if cfg.Environment!="local" {
			host,_,err:=net.SplitHostPort(r.RemoteAddr)
			forwarded:=r.Header.Values("X-Forwarded-For")
			protos:=r.Header.Values("X-Forwarded-Proto")
			if err!=nil || !net.ParseIP(host).Equal(cfg.TrustedProxyIP) || origin==nil ||
				!strings.EqualFold(r.Host,origin.Host) || len(forwarded)!=1 || len(protos)!=1 || protos[0]!="https" {
				writeStatus(sw,http.StatusForbidden,"invalid_ingress");return
			}
			ip:=net.ParseIP(forwarded[0])
			if ip==nil { writeStatus(sw,http.StatusForbidden,"invalid_ingress");return }
			r=r.Clone(r.Context())
			r.RemoteAddr=net.JoinHostPort(ip.String(),"0")
			w.Header().Set("Strict-Transport-Security","max-age=31536000")
		}
		next.ServeHTTP(sw,r)
	})
}
