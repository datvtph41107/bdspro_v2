package main

import (
	"bytes"
	"context"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// This test serves the built React application and the real router on one
// TLS loopback origin. Fixture endpoints exist only in this test binary.
func TestBrowserAuthGate(t *testing.T) {
	if os.Getenv("BDS_AUTH_GATE") != "1" || os.Getenv("BDS_BROWSER_GATE") != "1" {
		t.Skip("requires isolated scripts/auth-gate.sh --browser")
	}
	dsn := os.Getenv("BDS_AUTH_GATE_URL")
	u, err := url.Parse(dsn)
	if err != nil || u.Scheme != "postgres" || u.Hostname() != "127.0.0.1" || u.Path != "/bdspro_auth_gate" || u.Query().Get("sslmode") != "disable" {
		t.Fatal("refusing non-lab database")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 4*time.Minute)
	defer cancel()
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil { t.Fatal("lab database configuration failed") }
	defer pool.Close()
	var marker string
	if err := pool.QueryRow(ctx,"SELECT marker FROM auth_gate_marker").Scan(&marker); err != nil || marker != "disposable-auth-gate-v1" { t.Fatal("missing disposable marker") }
	var version int
	var dirty bool
	if err := pool.QueryRow(ctx,"SELECT version,dirty FROM schema_migrations").Scan(&version,&dirty); err != nil || version != 23 || dirty { t.Fatal("expected clean schema version 23") }
	dist, err := filepath.Abs("frontend/dist")
	if err != nil { t.Fatal("resolve frontend build") }
	if _,err := os.Stat(filepath.Join(dist,"index.html")); err != nil { t.Fatal("missing frontend production build") }
	const emailA = "browser-a@example.invalid"
	const emailB = "browser-b@example.invalid"
	const changedEmail = "browser-b-updated@example.invalid"
	const googleEmail = "bdspro-browser-gate-google-only@gmail.com"
	const googleChangedEmail = "browser-google-updated@example.invalid"
	const password = "Synthetic browser password 01!"
	hash,err:=hashPassword(password)
	if err != nil { t.Fatal("fixture password generation") }
	const enrollmentEmail = "browser-enrollment@example.invalid"
	for _,email:=range []string{emailA,emailB,enrollmentEmail} {
		if _,err:=pool.Exec(ctx,"INSERT INTO users(display_name,email,password_hash,email_verified_at) VALUES ($1,$2,$3,statement_timestamp())",email,email,hash); err!=nil { t.Fatal("browser fixture creation failed") }
	}
	const mfaEmail = "browser-mfa@example.invalid"
	var mfaID int64
	if err:=pool.QueryRow(ctx,"INSERT INTO users(display_name,email,password_hash,email_verified_at) VALUES ($1,$1,$2,statement_timestamp()) RETURNING id",mfaEmail,hash).Scan(&mfaID);err!=nil { t.Fatal("create browser MFA fixture") }
	key:=totpKeyConfig{ID:7,Key:bytes.Repeat([]byte{0x43},32)}
	generation:=bytes.Repeat([]byte{0x91},totpGenerationSize)
	envelope,err:=sealTOTPSecret(key.Key,key.ID,mfaID,generation,[]byte("12345678901234567890"))
	if err!=nil { t.Fatal("seal browser MFA fixture") }
	if _,err:=pool.Exec(ctx,"INSERT INTO user_totp_credentials(user_id,generation,secret_envelope,last_used_step) VALUES ($1,$2,$3,0)",mfaID,generation,envelope);err!=nil { t.Fatal("insert browser MFA fixture") }
	// Deterministic synthetic code only in disposable integration database.
	recoveryHash,valid:=recoveryCodeHash("AAAAAAAAAAAAAAAAAAAAAAAAAA")
	if !valid { t.Fatal("invalid synthetic recovery fixture") }
	if _,err:=pool.Exec(ctx,"INSERT INTO totp_recovery_codes(generation,code_hash) VALUES ($1,$2)",generation,recoveryHash[:]);err!=nil { t.Fatal("insert browser recovery fixture") }
	const signupEmail="browser-signup@example.invalid"
	mailbox,smtp:=startBrowserMailbox(t,emailA,emailB,changedEmail,googleEmail,googleChangedEmail,mfaEmail,enrollmentEmail,signupEmail)
	a,err:=newAuth(pool,config{
		DBQueryTimeout:10*time.Second,AuthKey:bytes.Repeat([]byte{0x42},32),
		SMTP:smtp,TOTPKey:key,
	})
	if err != nil { t.Fatal("initialize browser lab") }
	router:=newRouter(a,readyHandler(pool,2*time.Second))
	// Only this disposable test mux exposes enrollment. The application
	// newRouter still has no lifecycle mutation routes.
	enrollmentMux:=http.NewServeMux()
	enrollmentMux.HandleFunc("GET /api/v1/me/mfa",func(w http.ResponseWriter,r *http.Request){ a.writeMFAStatus(w,r,true) })
	enrollmentMux.HandleFunc("POST /api/v1/me/mfa/enroll/start",a.startTOTPEnrollment)
	enrollmentMux.HandleFunc("POST /api/v1/me/mfa/enroll/confirm",a.confirmTOTPEnrollment)
	enrollmentMux.HandleFunc("POST /api/v1/me/mfa/enroll/cancel",a.cancelTOTPEnrollment)
	enrollmentMux.HandleFunc("POST /api/v1/me/mfa/recovery/regenerate",a.regenerateRecoveryCodes)
	enrollmentMux.HandleFunc("POST /api/v1/me/mfa/disable",a.disableTOTP)
	enrollmentRouter:=a.sessionTransport(enrollmentMux)
	files:=http.FileServer(http.Dir(dist))
	server:=httptest.NewUnstartedServer(http.HandlerFunc(func(w http.ResponseWriter,r *http.Request){
		if r.URL.Path=="/__gate/google-login" {
			// Fixed synthetic provider profile, test binary only. Reuse the
			// actual cookie transport and Google identity transaction.
			if r.Method!=http.MethodPost || r.Header.Get("Origin")!=a.frontendURL ||
				r.Header.Get(sessionTransportHeader)!="cookie" {
				w.WriteHeader(http.StatusForbidden);return
			}
			req:=r.Clone(r.Context())
			req.URL.Path="/api/v1/auth/google/complete"
			a.sessionTransport(http.HandlerFunc(func(w http.ResponseWriter,r *http.Request){
				a.loginGoogle(w,r,googleProfile{Sub:"browser-gate-google-only-subject",Email:googleEmail,EmailVerified:true,Name:"Browser Google only"},false,nil)
			})).ServeHTTP(w,req)
			return
		}
		if r.URL.Path=="/__gate/expire" {
			// Test-only deterministic idle expiry. No production route or
			// arbitrary fixture mutation; restricted to browser A/B users.
			if r.Method!=http.MethodPost || r.Header.Get("Origin")!=a.frontendURL {
				w.WriteHeader(http.StatusForbidden); return
			}
			id,err:=strconv.ParseInt(r.Header.Get("X-BDSPro-Session"),10,64)
			if err!=nil || id<=0 { w.WriteHeader(http.StatusBadRequest);return }
			tag,err:=pool.Exec(r.Context(),`UPDATE sessions SET idle_expires_at=LEAST(expires_at,statement_timestamp()-interval '1 second')
				WHERE id=$1 AND user_id IN (SELECT id FROM users WHERE email IN ($2,$3))
				AND revoked_at IS NULL`,id,emailA,emailB)
			if err!=nil || tag.RowsAffected()!=1 { w.WriteHeader(http.StatusConflict);return }
			w.WriteHeader(http.StatusNoContent);return
		}
		if r.URL.Path=="/api/v1/me/mfa" || strings.HasPrefix(r.URL.Path,"/api/v1/me/mfa/") {
			enrollmentRouter.ServeHTTP(w,r);return
		}
		if strings.HasPrefix(r.URL.Path,"/api/") || r.URL.Path=="/health" || r.URL.Path=="/ready" {
			router.ServeHTTP(w,r);return
		}
		if strings.HasPrefix(r.URL.Path,"/auth/") { http.ServeFile(w,r,filepath.Join(dist,"index.html"));return }
		files.ServeHTTP(w,r)
	}))
	server.StartTLS()
	defer server.Close()
	a.frontendURL=server.URL
	other:=httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter,r *http.Request){
		if r.URL.Path=="/__gate/mailbox" { mailbox.serveLink(w,r,server.URL);return }
		w.Header().Set("Content-Type","text/html; charset=utf-8")
		_,_=w.Write([]byte("<!doctype html><title>Untrusted lab origin</title>"))
	}))
	defer other.Close()
	cmd:=exec.CommandContext(ctx,"node","tests/browser/browser-gate.mjs")
	cmd.Dir="frontend"
	// Do not pass the database URL, OTP key or CI credentials to the browser
	// process. Only paths needed by the pinned local test tooling.
	cmd.Env=[]string{"PATH="+os.Getenv("PATH"),"HOME="+os.Getenv("HOME"),
		"BDS_BROWSER_ORIGIN="+server.URL,"BDS_BROWSER_OTHER_ORIGIN="+other.URL}
	for _,key:=range []string{"PLAYWRIGHT_BROWSERS_PATH","TMPDIR","XDG_CACHE_HOME"} {
		if value,ok:=os.LookupEnv(key);ok { cmd.Env=append(cmd.Env,key+"="+value) }
	}
	out,err:=cmd.CombinedOutput()
	// Child reports fixed step names, not credentials or browser dumps.
	for _,line:=range strings.Split(string(out),"\n") {
		if strings.HasPrefix(line,"PASS: browser ") || strings.HasPrefix(line,"FAIL: browser ") { t.Log(line) }
	}
	if err!=nil { t.Fatal("browser integration gate failed; see safe stage diagnostics") }
	if !mailbox.receivedAlerts(emailB,changedEmail) || !mailbox.receivedAlerts(googleEmail,googleChangedEmail) { t.Fatal("email change alerts missing from disposable mailbox") }
	t.Log("PASS: browser actual SMTP submission and old/new mailbox security alerts")
	t.Log("Chromium HTTPS loopback browser acceptance completed; external SMTP and live Google not exercised")
}
