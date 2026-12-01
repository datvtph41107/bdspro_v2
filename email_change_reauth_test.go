package main

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func testGoogleOnlyEmailChange(t *testing.T,a *authService,router http.Handler,pool *pgxpool.Pool) {
	t.Helper()
	ctx,cancel:=context.WithTimeout(context.Background(),20*time.Second)
	defer cancel()
	const oldEmail="gate-google-only-change@gmail.com"
	const newEmail="gate-google-only-updated@example.invalid"
	p:=googleProfile{Sub:"gate-google-only-change-subject",Email:oldEmail,EmailVerified:true,Name:"Google only change"}
	login:=func() string {
		w:=httptest.NewRecorder()
		a.loginGoogle(w,httptest.NewRequest("POST","/synthetic-google",nil),p,false,nil)
		var body map[string]any
		_=json.Unmarshal(w.Body.Bytes(),&body)
		res:=gateResponse{code:w.Code,body:body}
		gateExpect(t,res,200,"")
		return gateString(t,body,"accessToken")
	}
	post:=func(path,token string,body any)gateResponse{return gateRequest(router,http.MethodPost,"/api/v1/"+path,token,body)}
	get:=func(path,token string)gateResponse{return gateRequest(router,http.MethodGet,"/api/v1/"+path,token,nil)}
	token,other:=login(),login()
	before:=get("me",token)
	gateExpect(t,before,200,"")
	id:=gateString(t,before.body,"id")
	if before.body["hasPassword"]!=false { t.Fatal("fixture must be passwordless") }
	gateExpect(t,post("me/email/change/reauth","",nil),401,"invalid_session")
	gateExpect(t,post("auth/reauth",token,map[string]string{"purpose":"change_email","currentPassword":gatePassword}),409,"password_not_set")
	gateExpect(t,post("me/email/change/reauth",token,nil),503,"delivery_failed")
	sessionHash,_:=tokenHash(token)
	var bounded bool
	if err:=pool.QueryRow(ctx,`SELECT p.expires_at<=s.expires_at AND p.expires_at<=s.idle_expires_at
		AND p.expires_at<=statement_timestamp()+interval '5 minutes'
		FROM reauthentication_proofs p JOIN sessions s ON p.session_id=s.id
		WHERE s.token_hash=$1 AND p.purpose='change_email'`,sessionHash).Scan(&bounded);err!=nil || !bounded { t.Fatal("missing or unbounded mailbox proof") }
	// HTTP gate SMTP intentionally disabled. Seed only the unknown mailed
	// capability; all authorization and mutation run through real handlers.
	proof,err:=newToken()
	if err!=nil { t.Fatal("mailbox fixture") }
	proofHash,_:=tokenHash(proof)
	if _,err:=pool.Exec(ctx,"UPDATE reauthentication_proofs SET token_hash=$1 WHERE session_id=(SELECT id FROM sessions WHERE token_hash=$2) AND purpose='change_email'",proofHash,sessionHash);err!=nil {t.Fatal("mailbox fixture hash")}
	body:=map[string]string{"newEmail":newEmail,"reauthToken":proof}
	// Reissuing rotates the proof even if delivery fails. An older
	// capability cannot become valid again.
	gateExpect(t,post("me/email/change/reauth",token,nil),503,"delivery_failed")
	gateExpect(t,post("me/email/change/request",token,body),400,"invalid_or_expired_reauth_proof")
	proof,err=newToken()
	if err!=nil { t.Fatal("rotated mailbox fixture") }
	proofHash,_=tokenHash(proof)
	body["reauthToken"]=proof
	if _,err:=pool.Exec(ctx,"UPDATE reauthentication_proofs SET token_hash=$1,expires_at=statement_timestamp()-interval '1 second' WHERE session_id=(SELECT id FROM sessions WHERE token_hash=$2) AND purpose='change_email'",proofHash,sessionHash);err!=nil {t.Fatal("expired mailbox fixture")}
	gateExpect(t,post("me/email/change/request",token,body),400,"invalid_or_expired_reauth_proof")
	if _,err:=pool.Exec(ctx,"UPDATE reauthentication_proofs SET expires_at=statement_timestamp()+interval '1 minute' WHERE session_id=(SELECT id FROM sessions WHERE token_hash=$1) AND purpose='change_email'",sessionHash);err!=nil {t.Fatal("valid mailbox fixture")}
	gateExpect(t,post("me/email/change/request",other,body),400,"invalid_or_expired_reauth_proof")
	gateExpect(t,post("me/sign-in-methods/google/unlink",token,map[string]string{"reauthToken":proof}),409,"last_sign_in_method")
	gateExpect(t,post("me/email/change/request",token,body),503,"delivery_failed")
	gateExpect(t,post("me/email/change/request",token,body),400,"invalid_or_expired_reauth_proof")
	link,err:=newToken()
	if err!=nil { t.Fatal("new mailbox fixture") }
	linkHash,_:=tokenHash(link)
	if _,err:=pool.Exec(ctx,"UPDATE email_change_requests SET link_hash=$1 WHERE session_id=(SELECT id FROM sessions WHERE token_hash=$2)",linkHash,sessionHash);err!=nil {t.Fatal("new mailbox fixture hash")}
	verify:=map[string]string{"newEmail":newEmail,"linkToken":link}
	gateExpect(t,post("me/email/change/verify",other,verify),400,"invalid_or_expired_email_change_link")
	gateExpect(t,post("me/email/change/verify",token,verify),200,"email_changed")
	gateExpect(t,get("auth/session",token),401,"invalid_session")
	gateExpect(t,get("auth/session",other),401,"invalid_session")
	// Provider subject remains canonical even if its asserted email is old.
	fresh:=get("me",login())
	gateExpect(t,fresh,200,"")
	if fresh.body["id"]!=id || fresh.body["email"]!=newEmail || fresh.body["hasPassword"]!=false {t.Fatal("Google-only email change altered canonical identity or password")}
	t.Log("PASS: Google-only current mailbox proof permits scoped email change without password")
}
