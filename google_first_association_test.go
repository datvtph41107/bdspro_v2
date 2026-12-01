package main

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestGoogleAutoLinkPolicy(t *testing.T) {
	const email="gate-gmail-policy@gmail.com"
	u:=db.User{Email:email,GoogleAutoLinkAllowed:true,PasswordHash:pgtype.Text{String:"synthetic",Valid:true},EmailVerifiedAt:pgtype.Timestamptz{Time:time.Now(),Valid:true}}
	p:=googleProfile{Email:email,EmailVerified:true,Sub:"synthetic-subject"}
	if !canAutoLinkGoogle(u,p) { t.Fatal("eligible Gmail association rejected") }
	for _,tc:=range []struct{name string; change func(*db.User,*googleProfile)}{
		{"unverified provider",func(_ *db.User,p *googleProfile){p.EmailVerified=false}},
		{"unverified account",func(u *db.User,_ *googleProfile){u.EmailVerifiedAt.Valid=false}},
		{"historical or disconnected",func(u *db.User,_ *googleProfile){u.GoogleAutoLinkAllowed=false}},
		{"no local password",func(u *db.User,_ *googleProfile){u.PasswordHash.Valid=false}},
		{"email mismatch",func(_ *db.User,p *googleProfile){p.Email="other@gmail.com"}},
		{"Workspace",func(u *db.User,p *googleProfile){u.Email="test@example.invalid";p.Email=u.Email;p.HostedDomain="example.invalid"}},
		{"third-party address",func(u *db.User,p *googleProfile){u.Email="test@example.invalid";p.Email=u.Email}},
		{"suffix lookalike",func(u *db.User,p *googleProfile){u.Email="test@evilgmail.com";p.Email=u.Email}},
		{"Gmail alias is not exact",func(_ *db.User,p *googleProfile){p.Email="gate-gmail-policy+alias@gmail.com"}},
	}{
		t.Run(tc.name,func(t *testing.T){user,profile:=u,p;tc.change(&user,&profile);if canAutoLinkGoogle(user,profile){t.Fatal("unsafe automatic association")}})
	}
}

// Invoked only by the disposable DB gate, after the existing lifecycle tests.
// The Google profile is synthetic: no provider network or external SMTP.
func testGoogleFirstAssociation(t *testing.T,a *authService,router http.Handler,pool *pgxpool.Pool) {
	t.Helper()
	ctx,cancel:=context.WithTimeout(context.Background(),20*time.Second)
	defer cancel()
	const email="bdspro-auth-gate-first-association@gmail.com"
	const username="first_association"
	const code="543210"
	post:=func(path,token string,body any)gateResponse{return gateRequest(router,http.MethodPost,"/api/v1/"+path,token,body)}
	get:=func(path,token string)gateResponse{return gateRequest(router,http.MethodGet,"/api/v1/"+path,token,nil)}
	login:=func(identifier string)string{
		t.Helper()
		res:=post("auth/login","",map[string]string{"identifier":identifier,"password":gatePassword})
		gateExpect(t,res,200,"")
		return gateString(t,res.body,"accessToken")
	}
	googleLogin:=func(p googleProfile)gateResponse{
		w:=httptest.NewRecorder()
		a.loginGoogle(w,httptest.NewRequest("POST","/synthetic-google",nil),p,false,nil)
		var result map[string]any
		_ = json.Unmarshal(w.Body.Bytes(),&result)
		return gateResponse{code:w.Code,body:result}
	}
	identity:=func(token string)string{
		t.Helper();res:=get("me",token);gateExpect(t,res,200,"");return gateString(t,res.body,"id")
	}
	reg:=post("auth/register","",map[string]string{"email":email,"username":username,"password":gatePassword})
	gateExpect(t,reg,503,"delivery_failed")
	browser:=gateString(t,reg.body,"browserToken")
	browserHash,ok:=tokenHash(browser)
	if !ok { t.Fatal("invalid registration fixture") }
	if _,err:=pool.Exec(ctx,"UPDATE email_verifications SET code_mac=$1 WHERE email=$2",a.registrationCodeMAC(email,code,browserHash),email);err!=nil { t.Fatal("seed registration fixture") }
	res:=post("auth/register/verify","",map[string]string{"email":email,"browserToken":browser,"code":code})
	gateExpect(t,res,201,"")
	id:=gateString(t,res.body,"id")
	allowed:=false
	if err:=pool.QueryRow(ctx,"SELECT google_auto_link_allowed FROM users WHERE email=$1",email).Scan(&allowed);err!=nil || !allowed { t.Fatal("new verified Gmail was not eligible") }
	token:=login(email)
	if identity(token)!=id { t.Fatal("email-first identity changed") }
	gateExpect(t,post("auth/logout",token,nil),200,"logged_out")
	// Another active session and recovery proof must end on method change.
	other:=login(username)
	gateExpect(t,post("auth/password/forgot","",map[string]string{"email":email}),202,"recovery_requested")
	p:=googleProfile{Email:email,EmailVerified:true,Sub:"gate-first-association-subject",Name:"Different Google name"}
	bad:=p;bad.EmailVerified=false
	gateExpect(t,googleLogin(bad),403,"email_verification_required")

	// Two synthetic different subjects race on the same email. Even if an
	// upstream identity assertion is surprising, never replace a mapping.
	profiles:=[]googleProfile{p,p}
	profiles[1].Sub="gate-first-association-conflict"
	type outcome struct{index int;res gateResponse}
	results:=make(chan outcome,2)
	start:=make(chan struct{})
	var wg sync.WaitGroup
	for i:=range profiles {wg.Add(1);go func(i int){defer wg.Done();<-start;results<-outcome{i,googleLogin(profiles[i])}}(i)}
	close(start);wg.Wait();close(results)
	winner:=-1
	googleToken:=""
	for item:=range results {
		switch item.res.code {
		case 200:
			if winner!=-1 {t.Fatal("two subjects linked to one account")}
			winner=item.index
			googleToken=gateString(t,item.res.body,"accessToken")
		case 409:
			if item.res.body["status"]!="account_link_required" && item.res.body["status"]!="google_already_linked" {t.Fatal("unexpected collision status")}
		default:t.Fatalf("unexpected Google association HTTP %d",item.res.code)
		}
	}
	if winner<0 || identity(googleToken)!=id {t.Fatal("association did not preserve account")}
	p=profiles[winner]
	var count int
	if err:=pool.QueryRow(ctx,"SELECT count(*) FROM users WHERE email=$1",email).Scan(&count);err!=nil || count!=1 {t.Fatal("duplicate identity")}
	if err:=pool.QueryRow(ctx,"SELECT google_auto_link_allowed FROM users WHERE email=$1",email).Scan(&allowed);err!=nil || allowed {t.Fatal("first-association permission not consumed")}
	if err:=pool.QueryRow(ctx,"SELECT count(*) FROM password_reset_links WHERE user_id=(SELECT id FROM users WHERE email=$1)",email).Scan(&count);err!=nil || count!=0 {t.Fatal("old reset proof survived association")}
	old:=get("auth/session",other)
	gateExpect(t,old,401,"invalid_session")
	if old.body["reason"]!="google_linked" {t.Fatal("wrong revocation reason")}
	gateExpect(t,get("auth/session",token),401,"invalid_session")
	account:=get("me",googleToken)
	if account.body["username"]!=username || account.body["displayName"]!=username {t.Fatal("provider replaced local profile")}
	gateExpect(t,post("auth/logout",googleToken,nil),200,"logged_out")
	token=login(username)
	if identity(token)!=id {t.Fatal("username login changed identity")}
	gateExpect(t,post("auth/logout",token,nil),200,"logged_out")
	res=googleLogin(p);gateExpect(t,res,200,"")
	googleToken=gateString(t,res.body,"accessToken")
	if identity(googleToken)!=id {t.Fatal("repeat Google login changed identity")}
	// Disconnect intent is permanent until an explicit authenticated relink.
	res=post("auth/reauth",googleToken,map[string]string{"purpose":"unlink_google","currentPassword":gatePassword})
	gateExpect(t,res,200,"reauthenticated")
	gateExpect(t,post("me/sign-in-methods/google/unlink",googleToken,map[string]string{"reauthToken":gateString(t,res.body,"reauthToken")}),200,"google_unlinked")
	gateExpect(t,googleLogin(p),409,"account_link_required")
	token=login(email)
	if identity(token)!=id {t.Fatal("disconnect broke password login")}

	// Historical users and third-party domains remain explicit-link only.
	hash,err:=hashPassword(gatePassword)
	if err!=nil {t.Fatal("fixture hash")}
	for _,fixture:=range []googleProfile{
		{Email:"bdspro-auth-gate-legacy@gmail.com",EmailVerified:true,Sub:"legacy-gmail-subject"},
		{Email:"gate-workspace@example.invalid",EmailVerified:true,HostedDomain:"example.invalid",Sub:"workspace-subject"},
		{Email:"gate-third-party@example.invalid",EmailVerified:true,Sub:"third-party-subject"},
	}{
		if _,err:=pool.Exec(ctx,"INSERT INTO users(display_name,email,password_hash,email_verified_at) VALUES ('Explicit link only',$1,$2,statement_timestamp())",fixture.Email,hash);err!=nil {t.Fatal("fixture creation")}
		res=googleLogin(fixture)
		if fixture.HostedDomain=="" && fixture.Email=="gate-third-party@example.invalid" {gateExpect(t,res,403,"email_verification_required")}else{gateExpect(t,res,409,"account_link_required")}
	}
	// Exercise the actual generated email-update query, not a manually
	// disabled flag. Gmail-to-Gmail changes must also consume eligibility.
	const oldAddress="bdspro-auth-gate-before-change@gmail.com"
	const newAddress="bdspro-auth-gate-after-change@gmail.com"
	if _,err:=pool.Exec(ctx,"INSERT INTO users(display_name,email,password_hash,email_verified_at,google_auto_link_allowed) VALUES ('Change fixture',$1,$2,statement_timestamp(),TRUE)",oldAddress,hash);err!=nil {t.Fatal("email change fixture creation")}
	q:=db.New(pool)
	before,err:=q.GetUserByEmail(ctx,oldAddress)
	if err!=nil || !before.GoogleAutoLinkAllowed {t.Fatal("email change fixture not eligible")}
	n,err:=q.UpdateUserEmail(ctx,db.UpdateUserEmailParams{ID:before.ID,OldEmail:oldAddress,NewEmail:newAddress})
	if err!=nil || n!=1 {t.Fatal("update email query failed")}
	after,err:=q.GetUserByEmail(ctx,newAddress)
	if err!=nil || after.ID!=before.ID || after.GoogleAutoLinkAllowed {t.Fatal("email mutation preserved obsolete Google eligibility")}
	gateExpect(t,googleLogin(googleProfile{Email:newAddress,EmailVerified:true,Sub:"changed-gmail-subject"}),409,"account_link_required")
	t.Log("PASS: Gmail-to-Gmail email update disables automatic association")
	t.Log("PASS: Gmail first association preserves user identity and explicit disconnect")
}
