package main

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Guarded integration lab only. No publicly exposed MFA enrollment yet.
func testMFARuntimeLogin(t *testing.T, ctx context.Context, pool *pgxpool.Pool) {
	key := totpKeyConfig{ID: 7, Key: bytes.Repeat([]byte{0x43}, 32)}
	a, err := newAuth(pool, config{DBQueryTimeout: 10*time.Second, AuthKey: bytes.Repeat([]byte{0x42},32),
		TOTPKey: key, FrontendURL:"https://app.example.invalid", SMTP:smtpConfig{TLSMode:"test-disabled",Timeout:time.Second}})
	if err != nil { t.Fatal("initialize MFA runtime lab") }
	router := newRouter(a,readyHandler(pool,2*time.Second))
	const email = "mfa-runtime@gmail.com"
	const subject = "mfa-runtime-subject"
	password, err := hashPassword(gatePassword)
	if err != nil { t.Fatal("hash fixture password") }
	var uid int64
	if err := pool.QueryRow(ctx,"INSERT INTO users(display_name,email,password_hash,email_verified_at,google_auto_link_allowed) VALUES ('MFA runtime',$1,$2,statement_timestamp(),true) RETURNING id",email,password).Scan(&uid);err!=nil { t.Fatal("create runtime fixture") }
	t.Cleanup(func(){
		for _,statement := range []string{
			"DELETE FROM user_totp_credentials WHERE user_id=$1",
			"DELETE FROM browser_contexts WHERE session_id IN (SELECT id FROM sessions WHERE user_id=$1)",
			"DELETE FROM sessions WHERE user_id=$1",
			"DELETE FROM user_oauth_accounts WHERE user_id=$1",
			"DELETE FROM password_reset_links WHERE user_id=$1",
			"DELETE FROM users WHERE id=$1",
		} {
			if _,err:=pool.Exec(ctx,statement,uid);err!=nil { t.Error("cleanup runtime fixture") }
		}
	})
	secret:=[]byte("12345678901234567890")
	gen:=bytes.Repeat([]byte{0x81},totpGenerationSize)
	env,err:=sealTOTPSecret(key.Key,key.ID,uid,gen,secret)
	if err!=nil { t.Fatal("seal runtime fixture") }
	if _,err:=pool.Exec(ctx,"INSERT INTO user_totp_credentials(user_id,generation,secret_envelope,last_used_step) VALUES ($1,$2,$3,0)",uid,gen,env);err!=nil { t.Fatal("create runtime credential") }
	codes,err:=newRecoveryCodes()
	if err!=nil { t.Fatal("create runtime recovery codes") }
	q:=db.New(pool)
	for _,code:=range codes {
		n,err:=q.CreateTOTPRecoveryCode(ctx,db.CreateTOTPRecoveryCodeParams{UserID:uid,Generation:gen,CodeHash:code.Hash[:]})
		if err!=nil||n!=1 { t.Fatal("store runtime code hash") }
	}
	browser,err:=newToken()
	if err!=nil { t.Fatal("create browser proof") }
	browserHash,_:=tokenHash(browser)
	otherBrowser,err:=newToken()
	if err!=nil { t.Fatal("create independent browser proof") }
	contextToken,err:=newToken()
	if err!=nil {t.Fatal("create context fixture")}
	request:=func(path string,body any,cookie bool)*httptest.ResponseRecorder {
		t.Helper()
		data,err:=json.Marshal(body)
		if err!=nil { t.Fatal("marshal test request") }
		r:=httptest.NewRequest(http.MethodPost,"/api/v1/"+path,bytes.NewReader(data))
		r.Header.Set("Content-Type","application/json")
		if cookie {
			r.Header.Set(sessionTransportHeader,"cookie")
			r.Header.Set("Origin",a.frontendURL)
			r.AddCookie(&http.Cookie{Name:browserContextName(true),Value:contextToken})
		}
		w:=httptest.NewRecorder()
		router.ServeHTTP(w,r)
		return w
	}
	response:=func(w *httptest.ResponseRecorder,code int,status string)map[string]any{
		t.Helper()
		var body map[string]any
		if err:=json.Unmarshal(w.Body.Bytes(),&body);err!=nil { t.Fatal("decode MFA response") }
		gateExpect(t,gateResponse{code:w.Code,body:body},code,status)
		if code!=200 && (body["accessToken"]!=nil || body["session"]!=nil || len(w.Result().Cookies())!=0) { t.Fatal("premature authentication credential") }
		return body
	}
	count:=func(table string,want int){
		t.Helper()
		var n int
		// Table names are fixed test literals.
		if err:=pool.QueryRow(ctx,"SELECT count(*) FROM "+table+" WHERE user_id=$1",uid).Scan(&n);err!=nil||n!=want { t.Fatalf("unexpected fixture row count in %s",table) }
	}
	login:=func(browserToken string,cookie bool)*httptest.ResponseRecorder{
		return request("auth/login",map[string]any{"email":email,"password":gatePassword,"browserToken":browserToken,"staySignedIn":true},cookie)
	}
	complete:=func(proof,browserToken,factor,code string,cookie bool)*httptest.ResponseRecorder {
		return request("auth/mfa/complete",map[string]string{"loginProof":proof,"browserToken":browserToken,"factor":factor,"code":code},cookie)
	}
	response(login("",false),400,"mfa_browser_proof_required")
	a.totpKey=totpKeyConfig{}
	response(login(browser,false),503,"mfa_unavailable")
	a.totpKey=key
	proof:=gateString(t,response(login(browser,true),202,"mfa_required"),"loginProof")
	count("sessions",0)
	gateExpect(t,gateRequest(router,http.MethodGet,"/api/v1/me",proof,nil),401,"invalid_session")
	response(complete(proof,otherBrowser,"recovery",codes[0].Code,true),401,"invalid_or_expired_mfa_proof")
	response(complete(proof,browser,"recovery",codes[0].Code,false),401,"invalid_or_expired_mfa_proof")
	response(complete(proof,browser,"recovery","bad",true),401,"invalid_mfa_code")
	count("sessions",0)
	w:=complete(proof,browser,"recovery",codes[0].Code,true)
	body:=response(w,200,"")
	var credential *http.Cookie
	for _,c:=range w.Result().Cookies(){if c.Name=="__Host-bdspro-session"{credential=c}}
	if body["accessToken"]!=nil || credential==nil || !credential.HttpOnly { t.Fatal("missing secure cookie transport") }
	count("sessions",1)
	response(complete(proof,browser,"recovery",codes[0].Code,true),401,"invalid_or_expired_mfa_proof")

	// Explicit Google linking cannot use password alone for an enabled account.
	sessionHash,_:=tokenHash(credential.Value)
	linkResponse:=httptest.NewRecorder()
	a.linkGoogle(linkResponse,httptest.NewRequest(http.MethodPost,"/synthetic-link",nil),googleProfile{Sub:subject,Email:email,EmailVerified:true},sessionHash,gatePassword,"","")
	response(linkResponse,403,"mfa_required")
	count("user_oauth_accounts",0)

	// Google first association remains uncommitted until factor success.
	googleLogin:=func()*httptest.ResponseRecorder{
		w:=httptest.NewRecorder()
		a.loginGoogle(w,httptest.NewRequest(http.MethodPost,"/synthetic-google",nil),
			googleProfile{Sub:subject,Email:email,EmailVerified:true},false,browserHash)
		return w
	}
	proof=gateString(t,response(googleLogin(),202,"mfa_required"),"loginProof")
	count("user_oauth_accounts",0)
	count("sessions",1)
	response(complete(proof,browser,"recovery",codes[0].Code,false),401,"invalid_mfa_code")
	count("user_oauth_accounts",0)
	step:=time.Now().Unix()/totpPeriod
	body=response(complete(proof,browser,"totp",totpCode(secret,step),false),200,"")
	access:=gateString(t,body,"accessToken")
	gateExpect(t,gateRequest(router,http.MethodGet,"/api/v1/me",access,nil),200,"")
	count("user_oauth_accounts",1)
	count("sessions",2)

	// A linked Google login still requires MFA, and a reused TOTP fails.
	proof=gateString(t,response(googleLogin(),202,"mfa_required"),"loginProof")
	response(complete(proof,browser,"totp",totpCode(secret,step),false),401,"invalid_mfa_code")
	count("sessions",2)
	response(complete(proof,browser,"recovery",codes[1].Code,false),429,"try_later")
	// A primary password reset invalidates every unfinished MFA login without
	// deleting the enrolled factor or granting a session.
	resetToken,err:=newToken()
	if err!=nil { t.Fatal("create reset fixture") }
	resetHash,_:=tokenHash(resetToken)
	if _,err:=pool.Exec(ctx,"INSERT INTO password_reset_links(user_id,token_hash,sent_at,expires_at) VALUES ($1,$2,statement_timestamp(),statement_timestamp()+interval '30 minutes')",uid,resetHash);err!=nil { t.Fatal("seed reset link") }
	response(request("auth/password/reset",map[string]string{"email":email,"resetToken":resetToken,"password":gateReplacement},false),200,"password_reset")
	response(complete(proof,browser,"recovery",codes[1].Code,false),401,"invalid_or_expired_mfa_proof")
	count("user_totp_credentials",1)
	count("sessions",2)
	t.Log("PASS: password and Google MFA runtime gate, cookie/bearer binding, deferred association, replay, shared budget and reset invalidation")

	// Advance only the lab budget window; login and step-up share the new window.
	if _,err:=pool.Exec(ctx,"UPDATE mfa_verification_budgets SET window_ends_at=statement_timestamp()-interval '1 second' WHERE user_id=$1",uid);err!=nil { t.Fatal("expire lab attempt window") }
	proof=gateString(t,response(request("auth/login",map[string]any{"email":email,"password":gateReplacement,"browserToken":browser},false),202,"mfa_required"),"loginProof")
	access=gateString(t,response(complete(proof,browser,"recovery",codes[1].Code,false),200,""),"accessToken")
	reauth:=func(purpose,factor,code string)gateResponse{
		return gateRequest(router,http.MethodPost,"/api/v1/auth/reauth",access,map[string]string{
			"purpose":purpose,"currentPassword":gateReplacement,"factor":factor,"code":code,
		})
	}
	gateExpect(t,reauth("change_password","",""),403,"mfa_required")
	gateExpect(t,reauth("change_password","recovery",codes[1].Code),401,"invalid_mfa_code")
	res:=reauth("change_password","recovery",codes[2].Code)
	gateExpect(t,res,200,"reauthenticated")
	reauthToken:=gateString(t,res.body,"reauthToken")
	gateExpect(t,reauth("change_email","recovery",codes[2].Code),401,"invalid_mfa_code")
	gateExpect(t,gateRequest(router,http.MethodPost,"/api/v1/me/email/change/request",access,map[string]string{
		"newEmail":"mfa-runtime-new@example.invalid","reauthToken":reauthToken,
	}),400,"invalid_or_expired_reauth_proof")
	gateExpect(t,gateRequest(router,http.MethodPost,"/api/v1/me/password/change",access,map[string]any{
		"newPassword":gateResetPassword,"reauthToken":reauthToken,"signOutOthers":true,
	}),200,"password_changed")
	gateExpect(t,gateRequest(router,http.MethodGet,"/api/v1/me",access,nil),401,"invalid_session")
	count("user_totp_credentials",1)
	var attempts int
	if err:=pool.QueryRow(ctx,"SELECT attempts FROM mfa_verification_budgets WHERE user_id=$1",uid).Scan(&attempts);err!=nil||attempts!=4 { t.Fatal("login and sensitive step-up did not share budget") }
	t.Log("PASS: fresh MFA reauthentication, shared login/step-up budget, purpose binding, recovery replay and password-change invalidation")
}
