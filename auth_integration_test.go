package main

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

const gatePassword = "Synthetic gate password 01!"
const gateReplacement = "Synthetic gate password 02!"
const gateResetPassword = "Synthetic gate password 03!"

type gateResponse struct {
	code int
	body map[string]any
}

func gateRequest(router http.Handler, method, path, token string, body any) gateResponse {
	var data []byte
	if body != nil { data, _ = json.Marshal(body) }
	r := httptest.NewRequest(method, path, bytes.NewReader(data))
	if body != nil { r.Header.Set("Content-Type", "application/json") }
	if token != "" { r.Header.Set("Authorization", "Bearer "+token) }
	w := httptest.NewRecorder()
	router.ServeHTTP(w, r)
	var result map[string]any
	_ = json.Unmarshal(w.Body.Bytes(), &result)
	return gateResponse{code:w.Code,body:result}
}

func gateExpect(t *testing.T, res gateResponse, code int, status string) {
	t.Helper()
	if res.code != code || (status != "" && res.body["status"] != status) {
		// Never include full body: it may contain a bearer or proof.
		t.Fatalf("expected HTTP %d (%s), got HTTP %d",code,status,res.code)
	}
}

func gateString(t *testing.T, body map[string]any,key string) string {
	t.Helper()
	v,ok:=body[key].(string)
	if !ok || v=="" { t.Fatalf("missing response field %s",key) }
	return v
}

func TestAuthenticationIntegrationGate(t *testing.T) {
	if os.Getenv("BDS_AUTH_GATE") != "1" { t.Skip("requires isolated scripts/auth-gate.sh") }
	dsn := os.Getenv("BDS_AUTH_GATE_URL")
	u,err:=url.Parse(dsn)
	if err!=nil || u.Scheme!="postgres" || u.Hostname()!="127.0.0.1" || u.Path!="/bdspro_auth_gate" || u.Query().Get("sslmode")!="disable" {
		t.Fatal("refusing non-lab database")
	}
	ctx,cancel:=context.WithTimeout(context.Background(),2*time.Minute)
	defer cancel()
	pool,err:=pgxpool.New(ctx,dsn)
	if err!=nil { t.Fatal("lab database configuration failed") }
	defer pool.Close()
	var marker string
	if err:=pool.QueryRow(ctx,"SELECT marker FROM auth_gate_marker").Scan(&marker);err!=nil || marker!="disposable-auth-gate-v1" {
		t.Fatal("missing disposable database marker")
	}
	expected, err := expectedSchemaVersion()
	if err != nil { t.Fatal(err) }
	if err := verifySchema(ctx, pool, expected); err != nil { t.Fatal(err) }
	var count int64
	if err:=pool.QueryRow(ctx,"SELECT count(*) FROM users").Scan(&count);err!=nil || count!=0 {
		t.Fatal("refusing nonempty lab")
	}
	t.Run("workspace deletion guard", func(t *testing.T) { testWorkspaceDeletionGuard(t, ctx, pool) })
	t.Run("workspace invitation contract", func(t *testing.T) { testWorkspaceInvitationContract(t, ctx, pool) })
	t.Run("pending TOTP persistence", func(t *testing.T) { testPendingTOTPEnrollment(t, ctx, pool) })
	t.Run("active TOTP replay persistence", func(t *testing.T) { testActiveTOTPReplay(t, ctx, pool) })
	t.Run("TOTP recovery persistence", func(t *testing.T) { testTOTPRecoveryPersistence(t, ctx, pool) })
	t.Run("MFA login proof and budget persistence", func(t *testing.T) { testMFALoginPersistence(t, ctx, pool) })
	t.Run("MFA runtime authentication", func(t *testing.T) { testMFARuntimeLogin(t,ctx,pool) })
	t.Run("MFA enrollment candidate", func(t *testing.T) { testMFAEnrollmentRuntime(t,ctx,pool) })
	// Deliberately fail SMTP before any network dial. Exercise committed
	// mutation behavior under delivery failure; delivery itself is NOT tested.
	a,err:=newAuth(pool,config{
		DBQueryTimeout:10*time.Second,
		AuthKey:bytes.Repeat([]byte{0x42},32),
		SMTP:smtpConfig{TLSMode:"test-disabled",Timeout:time.Second},
	})
	if err!=nil { t.Fatal("initialize lab auth") }
	router:=newRouter(a,readyHandler(pool,2*time.Second))
	post:=func(path,token string,body any) gateResponse { return gateRequest(router,http.MethodPost,"/api/v1/"+path,token,body) }
	get:=func(path,token string) gateResponse { return gateRequest(router,http.MethodGet,"/api/v1/"+path,token,nil) }
	exec:=func(sql string,args ...any) {
		t.Helper()
		if _,err:=pool.Exec(ctx,sql,args...);err!=nil { t.Fatal("lab fixture statement failed") }
	}
	login:=func(email,password string) string {
		t.Helper()
		res:=post("auth/login","",map[string]string{"email":email,"password":password})
		gateExpect(t,res,200,"")
		return gateString(t,res.body,"accessToken")
	}
	me:=func(token string) string {
		t.Helper()
		res:=get("me",token)
		gateExpect(t,res,200,"")
		return gateString(t,res.body,"id")
	}
	reauth:=func(token,purpose,password string) string {
		t.Helper()
		res:=post("auth/reauth",token,map[string]string{"purpose":purpose,"currentPassword":password})
		gateExpect(t,res,200,"reauthenticated")
		return gateString(t,res.body,"reauthToken")
	}
	invalid:=func(token,reason string) {
		t.Helper()
		gateExpect(t,get("me",token),401,"invalid_session")
		res:=get("auth/session",token)
		gateExpect(t,res,401,"invalid_session")
		if res.body["reason"]!=reason { t.Fatal("wrong revocation reason") }
	}
	googleLogin:=func(profile googleProfile) gateResponse {
		// Bypass only Google's network exchange. The actual local Google
		// identity transaction and session issuance still run.
		w:=httptest.NewRecorder()
		a.loginGoogle(w,httptest.NewRequest("POST","/synthetic-google",nil),profile,true,nil)
		var body map[string]any
		_ = json.Unmarshal(w.Body.Bytes(),&body)
		return gateResponse{code:w.Code,body:body}
	}
	const email="gate-local@example.invalid"
	const changedEmail="gate-new@example.invalid"
	const code="123456"
	gateExpect(t,get("me",""),401,"invalid_session")
	reg:=post("auth/register","",map[string]string{"email":" GATE-LOCAL@example.invalid ","displayName":"Gate Local","username":" Gate_Local ","password":gatePassword})
	gateExpect(t,reg,503,"delivery_failed")
	browser:=gateString(t,reg.body,"browserToken")
	browserHash,ok:=tokenHash(browser)
	if !ok { t.Fatal("bad registration browser token") }
	var deadlineOK bool
	if err:=pool.QueryRow(ctx,"SELECT expires_at > statement_timestamp()+interval '9 minutes' AND expires_at <= statement_timestamp()+interval '10 minutes' FROM email_verifications WHERE email=$1",email).Scan(&deadlineOK);err!=nil || !deadlineOK { t.Fatal("registration proof must have a ten-minute deadline") }
	// Replace the unknown undelivered OTP MAC with a synthetic fixture;
	// do not claim the mail delivery or OTP generation path was verified.
	exec("UPDATE email_verifications SET code_mac=$1 WHERE email=$2",a.registrationCodeMAC(email,code,browserHash),email)
	gateExpect(t,post("auth/login","",map[string]string{"email":email,"password":gatePassword}),401,"invalid_credentials")
	gateExpect(t,post("auth/register/verify","",map[string]string{"email":email,"browserToken":browser,"code":"12345678"}),400,"invalid_proof")
	gateExpect(t,post("auth/register/verify","",map[string]string{"email":email,"browserToken":browser,"code":"000000"}),400,"invalid_or_expired_code")
	otherBrowser,err:=newToken()
	if err!=nil { t.Fatal("fixture browser token generation") }
	gateExpect(t,post("auth/register/verify","",map[string]string{"email":email,"browserToken":otherBrowser,"code":code}),400,"invalid_or_expired_code")
	resendBody:=map[string]string{"email":email,"browserToken":browser}
	gateExpect(t,post("auth/register/resend","",resendBody),429,"resend_cooldown")
	exec("UPDATE email_verifications SET sent_at=statement_timestamp()-interval '61 seconds',expires_at=statement_timestamp()-interval '1 second' WHERE email=$1",email)
	gateExpect(t,post("auth/register/status","",resendBody),200,"verification_expired")
	gateExpect(t,post("auth/register/verify","",map[string]string{"email":email,"browserToken":browser,"code":code}),400,"invalid_or_expired_code")
	// SMTP intentionally fails, but resend must commit a new proof and reset attempts.
	gateExpect(t,post("auth/register/resend","",resendBody),503,"delivery_failed")
	var renewedMAC []byte
	var attempts int
	if err:=pool.QueryRow(ctx,"SELECT code_mac,attempts FROM email_verifications WHERE email=$1",email).Scan(&renewedMAC,&attempts);err!=nil || attempts!=0 || bytes.Equal(renewedMAC,a.registrationCodeMAC(email,code,browserHash)) { t.Fatal("resend did not replace old proof") }
	gateExpect(t,post("auth/register/verify","",map[string]string{"email":email,"browserToken":browser,"code":code}),400,"invalid_or_expired_code")
	// Use a known six-digit fixture for the concurrent verification test below.
	exec("UPDATE email_verifications SET code_mac=$1 WHERE email=$2",a.registrationCodeMAC(email,code,browserHash),email)
	// Seed a known mailbox link capability; SMTP is deliberately disabled.
	linkToken,err:=newToken()
	if err!=nil { t.Fatal("fixture link generation") }
	linkHash,_:=tokenHash(linkToken)
	exec("UPDATE email_verifications SET link_hash=$1 WHERE email=$2",linkHash,email)
	linkBody:=map[string]string{"email":email,"browserToken":browser,"linkToken":linkToken}
	gateExpect(t,post("auth/register/status","",resendBody),200,"verification_required")
	gateExpect(t,post("auth/register/verify/link","",map[string]string{"email":email,"browserToken":otherBrowser,"linkToken":linkToken}),400,"invalid_or_expired_verification_link")
	// Code and link race through the same transaction; only one creates user.
	proof:=map[string]string{"email":email,"browserToken":browser,"code":code}
	var wg sync.WaitGroup
	results:=make(chan gateResponse,2)
	for i:=0;i<2;i++ {
		wg.Add(1)
		go func(i int){ defer wg.Done(); if i==0 { results<-post("auth/register/verify","",proof) } else { results<-post("auth/register/verify/link","",linkBody) } }(i)
	}
	wg.Wait()
	close(results)
	success,rejected:=0,0
	for res:=range results {
		switch res.code { case 201: success++; case 400: rejected++; default: t.Fatalf("unexpected concurrent verify HTTP %d",res.code) }
	}
	if success!=1 || rejected!=1 { t.Fatal("concurrent registration did not have exactly one winner") }
	gateExpect(t,post("auth/register/status","",resendBody),200,"account_verified")
	gateExpect(t,post("auth/register/status","",map[string]string{"email":email,"browserToken":otherBrowser}),400,"invalid_challenge")
	gateExpect(t,post("auth/register/verify/link","",linkBody),400,"invalid_or_expired_verification_link")
	gateExpect(t,post("auth/register/verify","",proof),400,"invalid_or_expired_code")
	var cleared bool
	if err:=pool.QueryRow(ctx,"SELECT password_hash='' AND octet_length(code_mac)=0 AND link_hash IS NULL AND username IS NULL AND verified_user_id IS NOT NULL FROM email_verifications WHERE email=$1",email).Scan(&cleared);err!=nil || !cleared { t.Fatal("completed proof retains secrets") }
	if err:=pool.QueryRow(ctx,"SELECT count(*) FROM users WHERE email=$1",email).Scan(&count);err!=nil || count!=1 { t.Fatal("duplicate account invariant") }
	gateExpect(t,post("auth/register","",map[string]string{"email":email,"displayName":"Duplicate","password":gatePassword}),409,"email_already_exists")
	gateExpect(t,post("auth/register","",map[string]string{"email":"other-name@example.invalid","displayName":"Duplicate username","username":"GATE_LOCAL","password":gatePassword}),409,"username_already_exists")
	tokenA:=login(email,gatePassword)
	remembered:=post("auth/login","",map[string]any{"email":email,"password":gatePassword,"staySignedIn":true})
	gateExpect(t,remembered,200,"")
	tokenB:=gateString(t,remembered.body,"accessToken")
	assertPolicy:=func(token,mode string,absolute,idle int) {
		t.Helper()
		h,_:=tokenHash(token)
		var matches bool
		if err:=pool.QueryRow(ctx,"SELECT session_mode=$2 AND EXTRACT(EPOCH FROM (expires_at-created_at))=$3 AND EXTRACT(EPOCH FROM (idle_expires_at-last_seen_at))=$4 FROM sessions WHERE token_hash=$1",h,mode,absolute,idle).Scan(&matches);err!=nil || !matches { t.Fatal("incorrect stored session policy") }
		status:=get("auth/session",token)
		gateExpect(t,status,200,"active")
		fields,ok:=status.body["session"].(map[string]any)
		if !ok || fields["mode"]!=mode { t.Fatal("missing effective session mode") }
	}
	assertPolicy(tokenA,"short",43200,1800)
	assertPolicy(tokenB,"remembered",604800,86400)
	// Status reads must not renew idle. Real activity renews only within cap.
	shortHash,_:=tokenHash(tokenA)
	exec("UPDATE sessions SET last_seen_at=statement_timestamp()-interval '2 minutes',idle_expires_at=statement_timestamp()+interval '28 minutes' WHERE token_hash=$1",shortHash)
	var before,after time.Time
	if err:=pool.QueryRow(ctx,"SELECT idle_expires_at FROM sessions WHERE token_hash=$1",shortHash).Scan(&before);err!=nil { t.Fatal("read idle deadline") }
	gateExpect(t,get("auth/session",tokenA),200,"active")
	if err:=pool.QueryRow(ctx,"SELECT idle_expires_at FROM sessions WHERE token_hash=$1",shortHash).Scan(&after);err!=nil || !after.Equal(before) { t.Fatal("status renewed session") }
	gateExpect(t,post("auth/session/activity",tokenA,nil),200,"activity_recorded")
	if err:=pool.QueryRow(ctx,"SELECT idle_expires_at FROM sessions WHERE token_hash=$1",shortHash).Scan(&after);err!=nil || !after.After(before) { t.Fatal("activity did not renew idle") }
	exec("UPDATE sessions SET expires_at=statement_timestamp()+interval '10 minutes',idle_expires_at=statement_timestamp()+interval '9 minutes',last_seen_at=statement_timestamp()-interval '2 minutes' WHERE token_hash=$1",shortHash)
	gateExpect(t,post("auth/session/activity",tokenA,nil),200,"activity_recorded")
	var bounded bool
	if err:=pool.QueryRow(ctx,"SELECT idle_expires_at=expires_at FROM sessions WHERE token_hash=$1",shortHash).Scan(&bounded);err!=nil || !bounded { t.Fatal("activity exceeded absolute deadline") }
	id:=me(tokenA)
	if me(tokenB)!=id { t.Fatal("identity changed between logins") }
	alias:=post("auth/login","",map[string]string{"identifier":" GATE_LOCAL ","password":gatePassword})
	gateExpect(t,alias,200,"")
	if me(gateString(t,alias.body,"accessToken"))!=id { t.Fatal("username login changed identity") }
	gateExpect(t,post("auth/login","",map[string]string{"identifier":"missing_alias","password":gatePassword}),401,"invalid_credentials")
	gateExpect(t,post("auth/login","",map[string]string{"identifier":"gate_local","email":email,"password":gatePassword}),400,"invalid_request")

	googleProfileFixture:=googleProfile{Sub:"gate-google-subject",Email:"gate-google@gmail.com",EmailVerified:true,Name:"Gate Google"}
	g:=googleLogin(googleProfileFixture)
	gateExpect(t,g,200,"")
	googleToken:=gateString(t,g.body,"accessToken")
	googleID:=me(googleToken)
	assertPolicy(googleToken,"remembered",604800,86400)
	if googleID==id { t.Fatal("account isolation failed") }
	gateExpect(t,gateRequest(router,http.MethodPut,"/api/v1/me/profile",googleToken,map[string]string{"username":"gate_local","displayName":"Gate Google","occupation":"broker"}),409,"username_already_exists")
	gateExpect(t,gateRequest(router,http.MethodPut,"/api/v1/me/profile",googleToken,map[string]string{"username":" Gate_Google ","displayName":"Gate Google","occupation":"broker"}),200,"profile_saved")
	gateExpect(t,gateRequest(router,http.MethodPut,"/api/v1/me/profile",googleToken,map[string]string{"username":"other_alias","displayName":"Gate Google","occupation":"broker"}),409,"username_immutable")
	gateExpect(t,post("auth/reauth",googleToken,map[string]string{"purpose":"unlink_google","currentPassword":gatePassword}),409,"password_not_set")

	session:=get("auth/session",tokenB)
	gateExpect(t,session,200,"active")
	sessionFields,ok:=session.body["session"].(map[string]any)
	if !ok { t.Fatal("missing session metadata") }
	sid:=gateString(t,sessionFields,"id")
	gateExpect(t,gateRequest(router,http.MethodDelete,"/api/v1/me/sessions/"+sid,googleToken,nil),404,"session_not_found")
	gateExpect(t,gateRequest(router,http.MethodDelete,"/api/v1/me/sessions/"+sid,tokenA,nil),200,"session_revoked")
	invalid(tokenB,"revoked_by_user")
	if me(tokenA)!=id { t.Fatal("current session revoked unexpectedly") }

	tokenB=login(email,gatePassword)
	changeProof:=reauth(tokenA,"change_password",gatePassword)
	changeBody:=map[string]any{"reauthToken":changeProof,"newPassword":gateReplacement,"signOutOthers":false}
	gateExpect(t,post("me/password/change",tokenB,changeBody),400,"invalid_or_expired_reauth_proof")
	gateExpect(t,post("me/password/change",tokenA,changeBody),200,"password_changed")
	invalid(tokenA,"password_changed")
	if me(tokenB)!=id { t.Fatal("unchecked other session should remain active") }
	gateExpect(t,post("auth/login","",map[string]string{"email":email,"password":gatePassword}),401,"invalid_credentials")
	tokenA=login(email,gateReplacement)

	// Purpose and session isolation, then real link request handler
	// with intentional SMTP failure. Seed only the undelivered link hash.
	emailProof:=reauth(tokenA,"change_email",gateReplacement)
	gateExpect(t,post("me/email/change/request",tokenA,map[string]string{"newEmail":changedEmail,"reauthToken":emailProof}),503,"delivery_failed")
	hashA,_:=tokenHash(tokenA)
	var emailLinkBounded bool
	if err:=pool.QueryRow(ctx,"SELECT e.expires_at<=s.idle_expires_at AND e.expires_at<=s.expires_at AND e.expires_at<=e.sent_at+interval '10 minutes' AND octet_length(e.link_hash)=32 FROM email_change_requests e JOIN sessions s ON s.id=e.session_id WHERE s.token_hash=$1",hashA).Scan(&emailLinkBounded);err!=nil || !emailLinkBounded {t.Fatal("email change deadline or proof invariant")}
	oldLink,err:=newToken()
	if err!=nil {t.Fatal("link fixture")}
	oldLinkHash,_:=tokenHash(oldLink)
	exec("UPDATE email_change_requests SET link_hash=$1,sent_at=statement_timestamp()-interval '61 seconds' WHERE session_id=(SELECT id FROM sessions WHERE token_hash=$2)",oldLinkHash,hashA)
	emailProof=reauth(tokenA,"change_email",gateReplacement)
	gateExpect(t,post("me/email/change/request",tokenA,map[string]string{"newEmail":changedEmail,"reauthToken":emailProof}),503,"delivery_failed")
	gateExpect(t,post("me/email/change/verify",tokenA,map[string]string{"newEmail":changedEmail,"linkToken":oldLink}),400,"invalid_or_expired_email_change_link")
	link,err:=newToken()
	if err!=nil {t.Fatal("link fixture")}
	emailChangeLinkHash,_:=tokenHash(link)
	exec("UPDATE email_change_requests SET link_hash=$1 WHERE session_id=(SELECT id FROM sessions WHERE token_hash=$2)",emailChangeLinkHash,hashA)
	verifyBody:=map[string]string{"newEmail":changedEmail,"linkToken":link}
	gateExpect(t,post("me/email/change/verify",tokenB,verifyBody),400,"invalid_or_expired_email_change_link")
	gateExpect(t,post("me/email/change/verify",googleToken,verifyBody),400,"invalid_or_expired_email_change_link")
	gateExpect(t,post("me/email/change/verify",tokenA,map[string]string{"newEmail":changedEmail,"oldCode":"12345678","newCode":"87654321"}),400,"invalid_request")
	exec("UPDATE email_change_requests SET expires_at=statement_timestamp()-interval '1 second' WHERE session_id=(SELECT id FROM sessions WHERE token_hash=$1)",hashA)
	gateExpect(t,post("me/email/change/verify",tokenA,verifyBody),400,"invalid_or_expired_email_change_link")
	if me(tokenA)!=id {t.Fatal("invalid link changed identity")}
	exec("UPDATE email_change_requests SET expires_at=statement_timestamp()+interval '1 minute' WHERE session_id=(SELECT id FROM sessions WHERE token_hash=$1)",hashA)
	gateExpect(t,post("me/email/change/verify",tokenA,verifyBody),200,"email_changed")
	gateExpect(t,post("me/email/change/verify",tokenA,verifyBody),401,"invalid_session")
	t.Log("PASS: email change link rotation, session binding, expiry and one-use mutation")
	invalid(tokenA,"email_changed")
	invalid(tokenB,"email_changed")
	tokenA=login(changedEmail,gateReplacement)
	if me(tokenA)!=id || me(googleToken)!=googleID { t.Fatal("email change violated account isolation") }
	if gateString(t,get("me",tokenA).body,"username")!="gate_local" { t.Fatal("email change lost username") }

	// Removed OTP routes and unknown reset capabilities must not work.
	gateExpect(t,post("auth/password/reset/resend","",map[string]string{}),404,"")
	gateExpect(t,post("auth/password/reset/verify","",map[string]string{}),404,"")
	legacyToken,err:=newToken()
	if err!=nil { t.Fatal("legacy fixture token generation") }
	// Migration 19 removes the old proof store. An arbitrary correctly shaped
	// capability must still be rejected by the link-only API.
	gateExpect(t,post("auth/password/reset","",map[string]string{"email":googleProfileFixture.Email,"resetToken":legacyToken,"password":gateResetPassword}),400,"invalid_or_expired_reset_token")
	if me(googleToken)!=googleID { t.Fatal("legacy OTP proof changed session") }
	gateExpect(t,post("auth/password/forgot","",map[string]string{"email":googleProfileFixture.Email}),202,"recovery_requested")
	if err:=pool.QueryRow(ctx,"SELECT expires_at > statement_timestamp()+interval '29 minutes' AND expires_at <= statement_timestamp()+interval '30 minutes' FROM password_reset_links WHERE user_id=(SELECT id FROM users WHERE email=$1)",googleProfileFixture.Email).Scan(&deadlineOK);err!=nil || !deadlineOK { t.Fatal("new reset link must have a thirty-minute deadline") }
	// Seed a reset capability for Google-only account; this exercises the
	// actual reset handler, not the external delivery or provider consent.
	resetToken,err:=newToken()
	if err!=nil { t.Fatal("fixture token generation") }
	resetHash,_:=tokenHash(resetToken)
	exec("UPDATE password_reset_links SET token_hash=$1,expires_at=statement_timestamp()+interval '10 minutes' WHERE user_id=(SELECT id FROM users WHERE email=$2)",resetHash,googleProfileFixture.Email)
	resetBody:=map[string]string{"email":googleProfileFixture.Email,"resetToken":resetToken,"password":gateResetPassword}
	exec("UPDATE password_reset_links SET expires_at=statement_timestamp()-interval '1 second' WHERE user_id=(SELECT id FROM users WHERE email=$1)",googleProfileFixture.Email)
	gateExpect(t,post("auth/password/reset","",resetBody),400,"invalid_or_expired_reset_token")
	if me(googleToken)!=googleID { t.Fatal("expired reset proof changed session") }
	exec("UPDATE password_reset_links SET expires_at=statement_timestamp()+interval '10 minutes' WHERE user_id=(SELECT id FROM users WHERE email=$1)",googleProfileFixture.Email)
	gateExpect(t,post("auth/password/reset","",resetBody),200,"password_reset")
	invalid(googleToken,"password_reset")
	gateExpect(t,post("auth/password/reset","",resetBody),400,"invalid_or_expired_reset_token")
	googleToken=login(googleProfileFixture.Email,gateResetPassword)
	if me(googleToken)!=googleID { t.Fatal("Google-first password setup changed user ID") }
	googleAlias:=post("auth/login","",map[string]string{"identifier":"gate_google","password":gateResetPassword})
	gateExpect(t,googleAlias,200,"")
	if me(gateString(t,googleAlias.body,"accessToken"))!=googleID { t.Fatal("Google-first username login changed user ID") }
	unlinkProof:=reauth(googleToken,"unlink_google",gateResetPassword)
	gateExpect(t,post("me/sign-in-methods/google/unlink",googleToken,map[string]string{"reauthToken":unlinkProof}),200,"google_unlinked")
	invalid(googleToken,"google_unlinked")
	googleToken=login(googleProfileFixture.Email,gateResetPassword)
	methods:=get("me/sign-in-methods",googleToken)
	gateExpect(t,methods,200,"")
	google,ok:=methods.body["google"].(map[string]any)
	if !ok || google["connected"]!=false { t.Fatal("Google mapping not disconnected") }
	gateExpect(t,googleLogin(googleProfileFixture),409,"account_link_required")
	// Local link transaction only; external OAuth code/state/PKCE is pending.
	w:=httptest.NewRecorder()
	h,_:=tokenHash(googleToken)
	a.linkGoogle(w,httptest.NewRequest("POST","/synthetic-link",nil),googleProfileFixture,h,gateResetPassword,"","")
	if w.Code!=200 { t.Fatalf("local link HTTP %d",w.Code) }
	invalid(googleToken,"google_linked")
	g=googleLogin(googleProfileFixture)
	gateExpect(t,g,200,"")
	if me(gateString(t,g.body,"accessToken"))!=googleID || me(tokenA)!=id { t.Fatal("relink violated account identity") }
	// Test expired sessions without sleeping or touching existing databases.
	hashA,_=tokenHash(tokenA)
	exec("UPDATE sessions SET idle_expires_at=statement_timestamp()-interval '1 second' WHERE token_hash=$1",hashA)
	invalid(tokenA,"idle_timeout")
	gateExpect(t,post("auth/session/activity",tokenA,nil),401,"invalid_session")
	// OAuth request mode is stored before redirect; callback consumes it once.
	// No provider request is made here.
	a.google.ClientID="synthetic-client"
	a.google.RedirectURI="http://localhost:3000/auth/google/callback"
	for _,stay:=range []bool{false,true} {
		res:=post("auth/google/start","",map[string]any{"intent":"login","staySignedIn":stay})
		gateExpect(t,res,200,"")
		redirect,err:=url.Parse(gateString(t,res.body,"authorizationUrl"))
		if err!=nil { t.Fatal("invalid OAuth authorization URL") }
		stateHash,ok:=tokenHash(redirect.Query().Get("state"))
		if !ok { t.Fatal("invalid OAuth state") }
		var stored bool
		if err:=pool.QueryRow(ctx,"SELECT stay_signed_in FROM google_oauth_requests WHERE state_hash=$1",stateHash).Scan(&stored);err!=nil || stored!=stay { t.Fatal("OAuth request lost session preference") }
		browserHash,ok:=tokenHash(gateString(t,res.body,"browserToken"))
		if !ok { t.Fatal("invalid OAuth browser proof") }
		q:=db.New(pool)
		_,err=q.ConsumeGoogleOAuthRequest(ctx,db.ConsumeGoogleOAuthRequestParams{StateHash:stateHash,BrowserHash:make([]byte,32)})
		if !errors.Is(err,pgx.ErrNoRows) { t.Fatal("incorrect browser consumed OAuth request") }
		params:=db.ConsumeGoogleOAuthRequestParams{StateHash:stateHash,BrowserHash:browserHash}
		flow,err:=q.ConsumeGoogleOAuthRequest(ctx,params)
		if err!=nil || flow.StaySignedIn!=stay || flow.Intent!="login" { t.Fatal("OAuth consumption did not preserve requested session policy") }
		_,err=q.ConsumeGoogleOAuthRequest(ctx,params)
		if !errors.Is(err,pgx.ErrNoRows) { t.Fatal("OAuth state was reusable") }
	}
	// SEC-02.1: real router, two independent cookie-backed accounts, same
	// PostgreSQL authorization. Synthetic HTTPS origin; no real browser/TLS.
	a.frontendURL="https://app.example.invalid"
	testBrowserSessionTransport(t,router,changedEmail,gateReplacement,googleProfileFixture.Email,gateResetPassword,id,googleID)
	// A separate synthetic account exercises the shared alias-attempt budget.
	exec("INSERT INTO users(display_name,email,username,password_hash,email_verified_at) SELECT 'Rate lab','alias-rate@example.invalid','alias_rate',password_hash,statement_timestamp() FROM users WHERE email=$1",changedEmail)
	for i:=0;i<10;i++ {
		identifier:="alias_rate"
		if i%2==0 { identifier="alias-rate@example.invalid" }
		gateExpect(t,post("auth/login","",map[string]string{"identifier":identifier,"password":"wrong"}),401,"invalid_credentials")
	}
	gateExpect(t,post("auth/login","",map[string]string{"identifier":"alias_rate","password":gateReplacement}),429,"try_later")
	gateExpect(t,post("auth/login","",map[string]string{"identifier":"alias-rate@example.invalid","password":gateReplacement}),429,"try_later")

	// Different email locks must not allow two pending registrations to claim
	// the same username. The DB uniqueness constraint is the final arbiter.
	const raceUsername="race_username"
	raceEmails:=[]string{"username-race-a@example.invalid","username-race-b@example.invalid"}
	raceProofs:=make([]map[string]string,len(raceEmails))
	for i,address:=range raceEmails {
		res:=post("auth/register","",map[string]string{"email":address,"username":raceUsername,"password":gatePassword})
		gateExpect(t,res,503,"delivery_failed") // SMTP deliberately disabled
		browserToken:=gateString(t,res.body,"browserToken")
		browserHash,ok:=tokenHash(browserToken)
		if !ok { t.Fatal("invalid race browser fixture") }
		exec("UPDATE email_verifications SET code_mac=$1 WHERE email=$2",a.registrationCodeMAC(address,code,browserHash),address)
		raceProofs[i]=map[string]string{"email":address,"browserToken":browserToken,"code":code}
	}
	type usernameRaceResult struct { index int; response gateResponse }
	claims:=make(chan usernameRaceResult,2)
	start:=make(chan struct{})
	for i:=range raceProofs {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			<-start
			claims<-usernameRaceResult{i,post("auth/register/verify","",raceProofs[i])}
		}(i)
	}
	close(start)
	wg.Wait()
	close(claims)
	winner,loser:=-1,-1
	for claim:=range claims {
		switch claim.response.code {
		case 201:
			if winner!=-1 { t.Fatal("multiple username winners") }
			winner=claim.index
		case 409:
			gateExpect(t,claim.response,409,"username_already_exists")
			loser=claim.index
		default: t.Fatalf("unexpected username race HTTP %d",claim.response.code)
		}
	}
	if winner<0 || loser<0 { t.Fatal("username race must have one winner and one loser") }
	var winningID int64
	if err:=pool.QueryRow(ctx,"SELECT id FROM users WHERE username=$1 AND email=$2",raceUsername,raceEmails[winner]).Scan(&winningID);err!=nil { t.Fatal("winning username not persisted") }
	if err:=pool.QueryRow(ctx,"SELECT count(*) FROM users WHERE email=$1",raceEmails[loser]).Scan(&count);err!=nil || count!=0 { t.Fatal("losing registration created a partial user") }
	gateExpect(t,post("auth/register/status","",map[string]string{"email":raceEmails[winner],"browserToken":raceProofs[winner]["browserToken"]}),200,"account_verified")
	gateExpect(t,post("auth/register/status","",map[string]string{"email":raceEmails[loser],"browserToken":raceProofs[loser]["browserToken"]}),200,"verification_required")
	t.Log("PASS: concurrent username claim is atomic across email identities")
	testGoogleFirstAssociation(t,a,router,pool)
	testGoogleOnlyEmailChange(t,a,router,pool)
	t.Log("HTTP lifecycle assertions completed; SMTP and external Google exchange intentionally not exercised")
}

func TestTokenAndOTPSeparation(t *testing.T) {
	token,err:=newToken()
	if err!=nil { t.Fatal("token generation") }
	h,ok:=tokenHash(token)
	if !ok || len(h)!=32 { t.Fatal("token format") }
	for _,invalid:=range []string{"",token+"=",strings.Repeat("A",42)} {
		if _,ok:=tokenHash(invalid);ok { t.Fatal("invalid token accepted") }
	}
	a:=&authService{key:bytes.Repeat([]byte{0x41},32)}
	code,err:=newRegistrationCode()
	if err!=nil || !validRegistrationCode(code) { t.Fatal("registration code generation") }
	for _,invalid:=range []string{"12345","12345678","12a456","１２３４５６"} {
		if validRegistrationCode(invalid) { t.Fatal("invalid registration code format accepted") }
	}
	if !validRegistrationCode("000001") { t.Fatal("leading zero rejected") }
	mac:=a.registrationCodeMAC("a@example.invalid",code,h)
	if bytes.Equal(mac,a.registrationCodeMAC("b@example.invalid",code,h)) ||
		bytes.Equal(mac,a.registrationCodeMAC("a@example.invalid",code,bytes.Repeat([]byte{0},32))) {
		t.Fatal("registration OTP MAC not bound to email/browser")
	}
	// Compare against the original generic MAC algorithm so renaming and
	// removing the unused purpose parameter cannot invalidate pending codes.
	oldMAC:=hmac.New(sha256.New,a.key)
	oldMAC.Write([]byte("register\x00a@example.invalid\x00"))
	oldMAC.Write(h)
	oldMAC.Write([]byte(code))
	if !hmac.Equal(mac,oldMAC.Sum(nil)) { t.Fatal("registration MAC compatibility lost") }
}
