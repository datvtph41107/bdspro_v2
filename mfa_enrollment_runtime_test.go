package main

import (
	"bytes"
	"context"
	"encoding/base32"
	"net/http"
	"net/url"
	"testing"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Register candidate handlers ONLY in this guarded integration lab.
func testMFAEnrollmentRuntime(t *testing.T,ctx context.Context,pool *pgxpool.Pool) {
	a,err:=newAuth(pool,config{DBQueryTimeout:10*time.Second,AuthKey:bytes.Repeat([]byte{0x42},32),
		TOTPKey:totpKeyConfig{ID:7,Key:bytes.Repeat([]byte{0x43},32)},FrontendURL:"https://app.example.invalid",
		SMTP:smtpConfig{TLSMode:"test-disabled",Timeout:time.Second}})
	if err!=nil { t.Fatal("initialize enrollment lab") }
	const email="mfa-enrollment-runtime@example.invalid"
	password,err:=hashPassword(gatePassword)
	if err!=nil { t.Fatal("hash enrollment fixture") }
	var uid int64
	if err:=pool.QueryRow(ctx,"INSERT INTO users(display_name,email,password_hash,email_verified_at) VALUES ('Enrollment lab',$1,$2,statement_timestamp()) RETURNING id",email,password).Scan(&uid);err!=nil { t.Fatal("create enrollment fixture") }
	t.Cleanup(func(){
		for _,statement:=range []string{"DELETE FROM user_totp_credentials WHERE user_id=$1","DELETE FROM sessions WHERE user_id=$1","DELETE FROM password_reset_links WHERE user_id=$1","DELETE FROM users WHERE id=$1"} {
			if _,err:=pool.Exec(ctx,statement,uid);err!=nil { t.Error("cleanup enrollment fixture") }
		}
	})
	router:=newRouter(a,readyHandler(pool,2*time.Second))
	lab:=http.NewServeMux()
	lab.HandleFunc("POST /api/v1/me/mfa/enroll/start",a.startTOTPEnrollment)
	lab.HandleFunc("POST /api/v1/me/mfa/enroll/confirm",a.confirmTOTPEnrollment)
	lab.HandleFunc("POST /api/v1/me/mfa/enroll/cancel",a.cancelTOTPEnrollment)
	lab.HandleFunc("POST /api/v1/me/mfa/recovery/regenerate",a.regenerateRecoveryCodes)
	lab.HandleFunc("POST /api/v1/me/mfa/disable",a.disableTOTP)
	lab.Handle("/",router)
	testRouter:=a.sessionTransport(lab)
	post:=func(path,token string,body any)gateResponse{
		return gateRequest(testRouter,http.MethodPost,"/api/v1/"+path,token,body)
	}
	login:=func()string {
		res:=post("auth/login","",map[string]string{"email":email,"password":gatePassword})
		gateExpect(t,res,200,"")
		return gateString(t,res.body,"accessToken")
	}
	first,other:=login(),login()
	checkMFAStatus:=func(token string, enabled bool, remaining int) {
		t.Helper()
		got:=gateRequest(router,http.MethodGet,"/api/v1/me/mfa",token,nil)
		gateExpect(t,got,200,"")
		if len(got.body)!=3 || got.body["enabled"]!=enabled || got.body["passwordConfigured"]!=true || got.body["recoveryCodesRemaining"]!=float64(remaining) {
			t.Fatal("unexpected MFA status snapshot")
		}
	}
	gateExpect(t,gateRequest(router,http.MethodGet,"/api/v1/me/mfa","",nil),401,"invalid_session")
	checkMFAStatus(first,false,0)
	start:=func(token string)gateResponse {
		return post("me/mfa/enroll/start",token,map[string]string{"currentPassword":gatePassword})
	}
	gateExpect(t,gateRequest(router,http.MethodPost,"/api/v1/me/mfa/enroll/start",first,map[string]string{"currentPassword":gatePassword}),404,"")
	gateExpect(t,start(""),401,"invalid_session")
	gateExpect(t,post("me/mfa/enroll/start",first,map[string]string{"currentPassword":"wrong"}),401,"invalid_credentials")
	res:=post("auth/reauth",first,map[string]string{"purpose":"change_password","currentPassword":gatePassword})
	gateExpect(t,res,200,"reauthenticated")
	oldProof:=gateString(t,res.body,"reauthToken")
	old:=start(first)
	gateExpect(t,old,200,"mfa_enrollment_pending")
	oldGen:=gateString(t,old.body,"generation")
	res=start(first)
	gateExpect(t,res,200,"mfa_enrollment_pending")
	gen:=gateString(t,res.body,"generation")
	u,err:=url.Parse(gateString(t,res.body,"provisioningURI"))
	if err!=nil||u.Scheme!="otpauth" { t.Fatal("invalid setup URI") }
	secret,err:=base32.StdEncoding.WithPadding(base32.NoPadding).DecodeString(u.Query().Get("secret"))
	if err!=nil||len(secret)!=totpSecretSize { t.Fatal("invalid setup secret") }
	confirm:=func(token,g,code string)gateResponse{
		return post("me/mfa/enroll/confirm",token,map[string]string{"generation":g,"code":code})
	}
	step:=time.Now().Unix()/totpPeriod
	code:=totpCode(secret,step)
	gateExpect(t,confirm(other,gen,code),400,"invalid_or_expired_enrollment")
	gateExpect(t,confirm(first,oldGen,code),400,"invalid_or_expired_enrollment")
	gateExpect(t,post("me/mfa/enroll/cancel",first,map[string]string{"generation":oldGen}),200,"mfa_enrollment_canceled")
	gateExpect(t,confirm(first,gen,"abcdef"),401,"invalid_mfa_code")
	// Exercise a real cancel and an expired pending setup on the other
	// session. Neither may activate or change the first session's setup.
	otherSetup:=start(other)
	gateExpect(t,otherSetup,200,"mfa_enrollment_pending")
	otherGen:=gateString(t,otherSetup.body,"generation")
	gateExpect(t,post("me/mfa/enroll/cancel",other,map[string]string{"generation":otherGen}),200,"mfa_enrollment_canceled")
	gateExpect(t,confirm(other,otherGen,code),400,"invalid_or_expired_enrollment")
	otherSetup=start(other)
	gateExpect(t,otherSetup,200,"mfa_enrollment_pending")
	otherGen=gateString(t,otherSetup.body,"generation")
	otherHash,_:=tokenHash(other)
	if _,err:=pool.Exec(ctx,"UPDATE pending_totp_enrollments SET created_at=statement_timestamp()-interval '6 minutes',expires_at=statement_timestamp()-interval '1 minute' WHERE session_id=(SELECT id FROM sessions WHERE token_hash=$1)",otherHash);err!=nil { t.Fatal("expire other fixture setup") }
	gateExpect(t,confirm(other,otherGen,code),400,"invalid_or_expired_enrollment")
	gateExpect(t,start(other),200,"mfa_enrollment_pending")

	// Fail the third recovery INSERT in the actual activation transaction.
	// This disposable-only trigger is not a migration or runtime test hook.
	// No tests run in parallel against this guarded database.
	installFailure:=func(){
		if _,err:=pool.Exec(ctx,`CREATE FUNCTION auth_gate_fail_recovery_insert() RETURNS trigger LANGUAGE plpgsql AS $gate$
	BEGIN
	    IF (SELECT count(*) FROM totp_recovery_codes WHERE generation=NEW.generation) >= 2 THEN
	        RAISE EXCEPTION 'auth gate synthetic recovery insertion failure';
	    END IF;
	    RETURN NEW;
	END;
	$gate$`);err!=nil { t.Fatal("create recovery failure fixture function") }
		if _,err:=pool.Exec(ctx,"CREATE TRIGGER auth_gate_fail_recovery_insert BEFORE INSERT ON totp_recovery_codes FOR EACH ROW EXECUTE FUNCTION auth_gate_fail_recovery_insert()");err!=nil { t.Fatal("create recovery failure fixture trigger") }
	}
	dropFailure:=func(){
		t.Helper()
		if _,err:=pool.Exec(ctx,"DROP TRIGGER IF EXISTS auth_gate_fail_recovery_insert ON totp_recovery_codes");err!=nil { t.Error("drop recovery failure fixture trigger") }
		if _,err:=pool.Exec(ctx,"DROP FUNCTION IF EXISTS auth_gate_fail_recovery_insert()");err!=nil { t.Error("drop recovery failure fixture function") }
	}
	t.Cleanup(dropFailure)
	installFailure()
	failed:=confirm(first,gen,totpCode(secret,time.Now().Unix()/totpPeriod))
	dropFailure()
	gateExpect(t,failed,500,"internal_error")
	if failed.body["recoveryCodes"]!=nil { t.Fatal("failed activation exposed recovery codes") }
	var activeCount,recoveryCount,pendingBefore,proofCount,sessionCount int
	if err:=pool.QueryRow(ctx,`SELECT
	    (SELECT count(*) FROM user_totp_credentials WHERE user_id=$1),
	    (SELECT count(*) FROM totp_recovery_codes r JOIN user_totp_credentials c ON r.generation=c.generation WHERE c.user_id=$1),
	    (SELECT count(*) FROM pending_totp_enrollments p JOIN sessions s ON p.session_id=s.id WHERE s.user_id=$1),
	    (SELECT count(*) FROM reauthentication_proofs p JOIN sessions s ON p.session_id=s.id WHERE s.user_id=$1),
	    (SELECT count(*) FROM active_sessions WHERE user_id=$1)`,uid).Scan(&activeCount,&recoveryCount,&pendingBefore,&proofCount,&sessionCount);err!=nil { t.Fatal("inspect failed activation transaction") }
	if activeCount!=0||recoveryCount!=0||pendingBefore!=2||proofCount!=1||sessionCount!=2 {
		t.Fatal("failed activation did not preserve preactivation state")
	}
	t.Log("PASS: activation recovery insert failure rolled back credential and preserved proofs, setup and sessions")

	// Two independent HTTP requests race for the same authorized setup.
	// Only one may return the newly committed recovery set.
	ready:=make(chan struct{})
	results:=make(chan gateResponse,2)
	code=totpCode(secret,time.Now().Unix()/totpPeriod)
	for i:=0;i<2;i++ {
		go func(){ <-ready; results<-confirm(first,gen,code) }()
	}
	close(ready)
	aResult,bResult:=<-results,<-results
	res=aResult
	loser:=bResult
	if bResult.code==200 { res,loser=bResult,aResult }
	gateExpect(t,res,200,"mfa_enabled")
	checkMFAStatus(first,true,10)
	gateExpect(t,gateRequest(router,http.MethodGet,"/api/v1/me/mfa",other,nil),401,"invalid_session")
	gateExpect(t,loser,409,"mfa_already_enabled")
	if loser.body["recoveryCodes"]!=nil { t.Fatal("second activation exposed recovery codes") }
	t.Log("PASS: concurrent activation returned exactly one recovery set")
	codes,ok:=res.body["recoveryCodes"].([]any)
	if !ok||len(codes)!=recoveryCodeCount { t.Fatal("missing one-time recovery set") }
	q:=db.New(pool)
	credential,err:=q.GetUserTOTPCredential(ctx,uid)
	if err!=nil||credential.LastUsedStep<step { t.Fatal("activation counter not consumed") }
	count,err:=q.CountTOTPRecoveryCodes(ctx,db.CountTOTPRecoveryCodesParams{UserID:uid,Generation:credential.Generation})
	if err!=nil||count!=int64(recoveryCodeCount) { t.Fatal("incomplete recovery persistence") }
	for _,raw:=range codes {
		value,ok:=raw.(string)
		h,valid:=recoveryCodeHash(value)
		var found bool
		if !ok||!valid { t.Fatal("invalid recovery response") }
		if err:=pool.QueryRow(ctx,"SELECT EXISTS(SELECT 1 FROM totp_recovery_codes WHERE generation=$1 AND code_hash=$2)",credential.Generation,h[:]).Scan(&found);err!=nil||!found { t.Fatal("returned recovery code not persisted") }
	}
	var pending int
	if err:=pool.QueryRow(ctx,"SELECT count(*) FROM pending_totp_enrollments p JOIN sessions s ON s.id=p.session_id WHERE s.user_id=$1",uid).Scan(&pending);err!=nil||pending!=0 { t.Fatal("pending setup survived activation") }
	gateExpect(t,gateRequest(testRouter,http.MethodGet,"/api/v1/me",other,nil),401,"invalid_session")
	gateExpect(t,gateRequest(testRouter,http.MethodGet,"/api/v1/me",first,nil),200,"")
	gateExpect(t,post("me/password/change",first,map[string]any{"reauthToken":oldProof,"newPassword":gateReplacement,"signOutOthers":true}),400,"invalid_or_expired_reauth_proof")
	gateExpect(t,confirm(first,gen,code),409,"mfa_already_enabled")
	gateExpect(t,start(first),409,"mfa_already_enabled")
	browser,err:=newToken()
	if err!=nil { t.Fatal("create browser proof") }
	res=post("auth/login","",map[string]string{"email":email,"password":gatePassword,"browserToken":browser})
	gateExpect(t,res,202,"mfa_required")
	t.Log("PASS: enrollment candidate, session/generation binding, activation recovery set, preactivation proof invalidation and other session revocation")

	// Regeneration is also private. The issuing session must prove password
	// and one existing factor, not merely possession of a session token.
	regenerate:=func(token,password,factor,value string)gateResponse{
		return post("me/mfa/recovery/regenerate",token,map[string]string{"currentPassword":password,"factor":factor,"code":value})
	}
	gateExpect(t,gateRequest(router,http.MethodPost,"/api/v1/me/mfa/recovery/regenerate",first,map[string]string{"currentPassword":gatePassword}),404,"")
	gateExpect(t,regenerate("",gatePassword,"recovery",codes[0].(string)),401,"invalid_session")
	gateExpect(t,regenerate(first,gatePassword,"",""),403,"mfa_required")

	// Create an additional authenticated session and a pending login proof
	// so successful regeneration can prove that both are invalidated.
	complete:=func(proof,value string)gateResponse{
		return post("auth/mfa/complete","",map[string]string{"loginProof":proof,"browserToken":browser,"factor":"recovery","code":value})
	}
	res=complete(gateString(t,res.body,"loginProof"),codes[9].(string))
	gateExpect(t,res,200,"")
	second:=gateString(t,res.body,"accessToken")
	res=post("auth/login","",map[string]string{"email":email,"password":gatePassword,"browserToken":browser})
	gateExpect(t,res,202,"mfa_required")
	pendingProof:=gateString(t,res.body,"loginProof")
	gateExpect(t,regenerate(first,"wrong","recovery",codes[0].(string)),401,"invalid_credentials")

	// Failure after deleting the old set and inserting two new hashes must
	// restore every unused old code, including the authorizing recovery code.
	installFailure()
	failed=regenerate(first,gatePassword,"recovery",codes[0].(string))
	dropFailure()
	gateExpect(t,failed,500,"internal_error")
	if failed.body["recoveryCodes"]!=nil { t.Fatal("failed regeneration exposed codes") }
	for i,raw:=range codes {
		h,_:=recoveryCodeHash(raw.(string))
		var found bool
		if err:=pool.QueryRow(ctx,"SELECT EXISTS(SELECT 1 FROM totp_recovery_codes WHERE generation=$1 AND code_hash=$2)",credential.Generation,h[:]).Scan(&found);err!=nil||found!=(i!=9) { t.Fatal("regeneration rollback did not preserve old set") }
	}
	gateExpect(t,gateRequest(testRouter,http.MethodGet,"/api/v1/me",second,nil),200,"")
	t.Log("PASS: failed regeneration preserved old hashes, authorizing recovery factor and sessions")
	res=regenerate(first,gatePassword,"recovery",codes[0].(string))
	gateExpect(t,res,200,"recovery_codes_regenerated")
	replacement,ok:=res.body["recoveryCodes"].([]any)
	if !ok||len(replacement)!=recoveryCodeCount { t.Fatal("incomplete replacement recovery set") }
	after,err:=q.GetUserTOTPCredential(ctx,uid)
	if err!=nil||!bytes.Equal(after.Generation,credential.Generation)||!bytes.Equal(after.SecretEnvelope,credential.SecretEnvelope)||after.LastUsedStep!=credential.LastUsedStep {
		t.Fatal("regeneration changed authenticator or replay counter")
	}
	count,err=q.CountTOTPRecoveryCodes(ctx,db.CountTOTPRecoveryCodesParams{UserID:uid,Generation:credential.Generation})
	if err!=nil||count!=int64(recoveryCodeCount) { t.Fatal("wrong replacement count") }
	for _,raw:=range codes {
		h,_:=recoveryCodeHash(raw.(string))
		var found bool
		if err:=pool.QueryRow(ctx,"SELECT EXISTS(SELECT 1 FROM totp_recovery_codes WHERE generation=$1 AND code_hash=$2)",credential.Generation,h[:]).Scan(&found);err!=nil||found { t.Fatal("old recovery code survived replacement") }
	}
	for _,raw:=range replacement {
		value,ok:=raw.(string)
		h,valid:=recoveryCodeHash(value)
		var found bool
		if !ok||!valid { t.Fatal("malformed replacement") }
		if err:=pool.QueryRow(ctx,"SELECT EXISTS(SELECT 1 FROM totp_recovery_codes WHERE generation=$1 AND code_hash=$2)",credential.Generation,h[:]).Scan(&found);err!=nil||!found { t.Fatal("replacement code missing") }
	}
	gateExpect(t,gateRequest(testRouter,http.MethodGet,"/api/v1/me",second,nil),401,"invalid_session")
	gateExpect(t,gateRequest(testRouter,http.MethodGet,"/api/v1/me",first,nil),200,"")
	gateExpect(t,complete(pendingProof,replacement[0].(string)),401,"invalid_or_expired_mfa_proof")
	gateExpect(t,regenerate(first,gatePassword,"recovery",codes[1].(string)),401,"invalid_mfa_code")
	// Login (1), wrong password (1), failed replacement (1), successful
	// replacement (1), old code (1) exhaust the shared durable budget.
	gateExpect(t,regenerate(first,gatePassword,"recovery",replacement[0].(string)),429,"try_later")
	var attempts int
	if err:=pool.QueryRow(ctx,"SELECT attempts FROM mfa_verification_budgets WHERE user_id=$1",uid).Scan(&attempts);err!=nil||attempts!=5 { t.Fatal("regeneration reset or refunded budget") }
	// Advance only the disposable fixture window to exercise the new set.
	if _,err:=pool.Exec(ctx,"UPDATE mfa_verification_budgets SET window_ends_at=statement_timestamp()-interval '1 second' WHERE user_id=$1",uid);err!=nil { t.Fatal("expire fixture budget") }
	res=post("auth/login","",map[string]string{"email":email,"password":gatePassword,"browserToken":browser})
	gateExpect(t,res,202,"mfa_required")
	res=complete(gateString(t,res.body,"loginProof"),replacement[0].(string))
	gateExpect(t,res,200,"")
	second=gateString(t,res.body,"accessToken")
	checkMFAStatus(first,true,9)
	checkMFAStatus(second,true,9)
	t.Log("PASS: recovery regeneration, old-set invalidation, unchanged authenticator, session/proof revocation and shared budget")

	disable:=func(token,password,factor,value string)gateResponse {
		return post("me/mfa/disable",token,map[string]string{"currentPassword":password,"factor":factor,"code":value})
	}
	gateExpect(t,gateRequest(router,http.MethodPost,"/api/v1/me/mfa/disable",first,map[string]string{"currentPassword":gatePassword}),404,"")
	gateExpect(t,disable("",gatePassword,"recovery",replacement[1].(string)),401,"invalid_session")
	gateExpect(t,disable(first,gatePassword,"",""),403,"mfa_required")
	gateExpect(t,disable(first,"wrong","recovery",replacement[1].(string)),401,"invalid_credentials")
	res=post("auth/login","",map[string]string{"email":email,"password":gatePassword,"browserToken":browser})
	gateExpect(t,res,202,"mfa_required")
	pendingProof=gateString(t,res.body,"loginProof")
	// A failure at session revocation occurs after the credential deletion
	// and its cascades. Verify the actual protected transaction restores them.
	if _,err:=pool.Exec(ctx,`CREATE FUNCTION auth_gate_fail_mfa_revocation() RETURNS trigger LANGUAGE plpgsql AS $gate$
	BEGIN
	    RAISE EXCEPTION 'auth gate synthetic MFA revocation failure';
	END;
	$gate$`);err!=nil { t.Fatal("create revocation failure fixture function") }
	dropRevocationFailure:=func(){
		if _,err:=pool.Exec(ctx,"DROP TRIGGER IF EXISTS auth_gate_fail_mfa_revocation ON sessions");err!=nil { t.Error("drop revocation failure fixture trigger") }
		if _,err:=pool.Exec(ctx,"DROP FUNCTION IF EXISTS auth_gate_fail_mfa_revocation()");err!=nil { t.Error("drop revocation failure fixture function") }
	}
	t.Cleanup(dropRevocationFailure)
	if _,err:=pool.Exec(ctx,"CREATE TRIGGER auth_gate_fail_mfa_revocation BEFORE UPDATE ON sessions FOR EACH ROW WHEN (OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL) EXECUTE FUNCTION auth_gate_fail_mfa_revocation()");err!=nil { t.Fatal("create revocation failure fixture trigger") }
	failed=disable(first,gatePassword,"recovery",replacement[1].(string))
	dropRevocationFailure()
	gateExpect(t,failed,500,"internal_error")
	after,err=q.GetUserTOTPCredential(ctx,uid)
	if err!=nil||!bytes.Equal(after.Generation,credential.Generation)||!bytes.Equal(after.SecretEnvelope,credential.SecretEnvelope) { t.Fatal("failed disable lost authenticator") }
	count,err=q.CountTOTPRecoveryCodes(ctx,db.CountTOTPRecoveryCodesParams{UserID:uid,Generation:credential.Generation})
	if err!=nil||count!=9 { t.Fatal("failed disable lost recovery codes") }
	h,_:=recoveryCodeHash(replacement[1].(string))
	var found bool
	if err:=pool.QueryRow(ctx,"SELECT EXISTS(SELECT 1 FROM totp_recovery_codes WHERE generation=$1 AND code_hash=$2)",credential.Generation,h[:]).Scan(&found);err!=nil||!found { t.Fatal("failed disable lost authorizing factor") }
	proofHash,_:=tokenHash(pendingProof)
	if err:=pool.QueryRow(ctx,"SELECT EXISTS(SELECT 1 FROM mfa_login_proofs WHERE token_hash=$1)",proofHash).Scan(&found);err!=nil||!found { t.Fatal("failed disable lost pending login proof") }
	if err:=pool.QueryRow(ctx,"SELECT attempts FROM mfa_verification_budgets WHERE user_id=$1",uid).Scan(&attempts);err!=nil||attempts!=3 { t.Fatal("failed disable refunded budget") }
	gateExpect(t,gateRequest(testRouter,http.MethodGet,"/api/v1/me",first,nil),200,"")
	gateExpect(t,gateRequest(testRouter,http.MethodGet,"/api/v1/me",second,nil),200,"")
	t.Log("PASS: disable revocation failure rolled back credential, cascades, factor and sessions")

	res=disable(first,gatePassword,"recovery",replacement[1].(string))
	gateExpect(t,res,200,"mfa_disabled")
	if res.body["signInRequired"]!=true||res.body["accessToken"]!=nil||res.body["recoveryCodes"]!=nil { t.Fatal("disable response granted credentials") }
	var activeLeft,codeLeft,proofLeft,budgetLeft,sessionLeft int
	if err:=pool.QueryRow(ctx,`SELECT
	    (SELECT count(*) FROM user_totp_credentials WHERE user_id=$1),
	    (SELECT count(*) FROM totp_recovery_codes WHERE generation=$2),
	    (SELECT count(*) FROM mfa_login_proofs WHERE generation=$2),
	    (SELECT count(*) FROM mfa_verification_budgets WHERE user_id=$1),
	    (SELECT count(*) FROM active_sessions WHERE user_id=$1)`,uid,credential.Generation).Scan(&activeLeft,&codeLeft,&proofLeft,&budgetLeft,&sessionLeft);err!=nil||activeLeft!=0||codeLeft!=0||proofLeft!=0||budgetLeft!=0||sessionLeft!=0 { t.Fatal("disable left active credential state or session") }
	gateExpect(t,gateRequest(testRouter,http.MethodGet,"/api/v1/me",first,nil),401,"invalid_session")
	gateExpect(t,gateRequest(testRouter,http.MethodGet,"/api/v1/me",second,nil),401,"invalid_session")
	gateExpect(t,complete(pendingProof,replacement[2].(string)),401,"invalid_or_expired_mfa_proof")
	res=post("auth/login","",map[string]string{"email":email,"password":gatePassword})
	gateExpect(t,res,200,"")
	fresh:=gateString(t,res.body,"accessToken")
	checkMFAStatus(fresh,false,0)
	gateExpect(t,gateRequest(router,http.MethodGet,"/api/v1/me/mfa",first,nil),401,"invalid_session")
	t.Log("PASS: MFA status follows activation, recovery consumption and retirement; revoked sessions cannot read it")
	gateExpect(t,disable(fresh,gatePassword,"recovery",replacement[2].(string)),409,"mfa_not_enabled")
	// Re-enrollment creates a different generation and never revives old codes.
	res=start(fresh)
	gateExpect(t,res,200,"mfa_enrollment_pending")
	newGen:=gateString(t,res.body,"generation")
	if newGen==gen { t.Fatal("retired generation reused") }
	u,err=url.Parse(gateString(t,res.body,"provisioningURI"))
	if err!=nil { t.Fatal("parse second enrollment URI") }
	newSecret,err:=base32.StdEncoding.WithPadding(base32.NoPadding).DecodeString(u.Query().Get("secret"))
	if err!=nil||len(newSecret)!=totpSecretSize { t.Fatal("decode second setup secret") }
	res=confirm(fresh,newGen,totpCode(newSecret,time.Now().Unix()/totpPeriod))
	gateExpect(t,res,200,"mfa_enabled")
	res=post("auth/login","",map[string]string{"email":email,"password":gatePassword,"browserToken":browser})
	gateExpect(t,res,202,"mfa_required")
	gateExpect(t,complete(gateString(t,res.body,"loginProof"),replacement[2].(string)),401,"invalid_mfa_code")
	t.Log("PASS: authorized disable, cascade retirement, all-session revocation, fresh password login and re-enrollment isolation")
}
