package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"strings"
)

func testBrowserSessionTransport(t *testing.T,router http.Handler,emailA,passwordA,emailB,passwordB,userA,userB string) {
	t.Helper()
	const origin="https://app.example.invalid"
	const name="__Host-bdspro-session"
	request:=func(method,path,expected,transport,requestOrigin,bearer string,body any,cookies ...*http.Cookie) (*httptest.ResponseRecorder,gateResponse) {
		var data []byte
		if body!=nil { data,_=json.Marshal(body) }
		r:=httptest.NewRequest(method,"/api/v1/"+path,bytes.NewReader(data))
		if body!=nil { r.Header.Set("Content-Type","application/json") }
		if expected!="" { r.Header.Set(sessionSelectorHeader,expected) }
		if transport!="" { r.Header.Set(sessionTransportHeader,transport) }
		if requestOrigin!="" { r.Header.Set("Origin",requestOrigin) }
		if bearer!="" { r.Header.Set("Authorization","Bearer "+bearer) }
		for _,cookie:=range cookies { r.AddCookie(cookie) }
		w:=httptest.NewRecorder()
		router.ServeHTTP(w,r)
		var result map[string]any
		_ = json.Unmarshal(w.Body.Bytes(),&result)
		return w,gateResponse{code:w.Code,body:result}
	}
	find:=func(w *httptest.ResponseRecorder,name string)*http.Cookie{
		for _,c:=range w.Result().Cookies(){if c.Name==name{return c}}
		return nil
	}
	contextCookie:=func()*http.Cookie{
		w,res:=request("GET","auth/browser-sessions","","discover",origin,"",nil)
		gateExpect(t,res,200,"")
		c:=find(w,browserContextName(true))
		if c==nil||!c.HttpOnly||!c.Secure||c.Path!="/"||c.Domain!=""||c.SameSite!=http.SameSiteStrictMode{t.Fatal("missing context cookie")}
		return c
	}
	type issued struct{id string; cookie *http.Cookie}
	loginRequest:=func(email,password string,remember bool,context *http.Cookie)(*httptest.ResponseRecorder,gateResponse){
		return request("POST","auth/login","","cookie",origin,"",map[string]any{"email":email,"password":password,"staySignedIn":remember},context)
	}
	readLogin:=func(w *httptest.ResponseRecorder,res gateResponse,remember bool)issued{
		t.Helper()
		gateExpect(t,res,200,"")
		if res.body["transport"]!="cookie"||res.body["accessToken"]!=nil||res.body["tokenType"]!=nil {t.Fatal("cookie login leaked bearer")}
		session,ok:=res.body["session"].(map[string]any);if !ok{t.Fatal("missing session metadata")}
		c:=find(w,name)
		if c==nil||!c.HttpOnly||!c.Secure||c.Path!="/"||c.Domain!=""||c.SameSite!=http.SameSiteStrictMode{t.Fatal("unsafe cookie flags")}
		if remember&&(c.MaxAge<=0||c.Expires.IsZero()){t.Fatal("remembered cookie missing deadline")}
		if !remember&&(c.MaxAge!=0||!c.Expires.IsZero()){t.Fatal("short cookie is persistent")}
		if strings.Contains(w.Body.String(),c.Value){t.Fatal("raw credential in JSON")}
		return issued{gateString(t,session,"id"),c}
	}
	login:=func(email,password string,remember bool,context *http.Cookie)issued{
		w,res:=loginRequest(email,password,remember,context)
		return readLogin(w,res,remember)
	}
	identity:=func(id string,context,c *http.Cookie,want int,user string){
		t.Helper()
		_,res:=request("GET","me",id,"","","",nil,context,c)
		gateExpect(t,res,want,"")
		if want==200&&gateString(t,res.body,"id")!=user{t.Fatal("identity mismatch")}
	}
	discover:=func(context,c *http.Cookie,want int,id string){
		t.Helper()
		w,res:=request("GET","auth/browser-sessions","","discover",origin,"",nil,context,c)
		gateExpect(t,res,200,"")
		list,ok:=res.body["sessions"].([]any)
		if !ok||len(list)!=want||strings.Contains(w.Body.String(),c.Value){t.Fatal("invalid discovery")}
		if want==1&&list[0].(map[string]any)["id"]!=id{t.Fatal("wrong current session")}
	}
	_,res:=request("POST","auth/login","","cookie",origin,"",map[string]any{"email":emailA,"password":passwordA})
	gateExpect(t,res,409,"browser_context_required")
	ctxA,ctxOther:=contextCookie(),contextCookie()
	a:=login(emailA,passwordA,false,ctxA)
	other:=login(emailA,passwordA,true,ctxOther)
	identity(a.id,ctxA,a.cookie,200,userA)
	identity(other.id,ctxOther,other.cookie,200,userA)
	identity(a.id,ctxOther,a.cookie,401,"")
	discover(ctxA,a.cookie,1,a.id)
	// Beginning or rejecting another sign-in must not revoke the current session.
	_, rejected:=loginRequest(emailB,"invalid fixture password",false,ctxA)
	gateExpect(t,rejected,401,"invalid_credentials")
	identity(a.id,ctxA,a.cookie,200,userA)
	discover(ctxA,a.cookie,1,a.id)


	// Reauthentication replaces the previous row in this context only.
	a2:=login(emailA,passwordA,false,ctxA)
	if a.id==a2.id {t.Fatal("credential not rotated")}
	identity(a.id,ctxA,a.cookie,401,"")
	identity(a.id,ctxA,a2.cookie,401,"")
	identity(a2.id,ctxA,a2.cookie,200,userA)
	identity(other.id,ctxOther,other.cookie,200,userA)

	// A second account in the same context replaces, rather than coexists.
	b:=login(emailB,passwordB,true,ctxA)
	identity(a2.id,ctxA,a2.cookie,401,"")
	identity(a2.id,ctxA,b.cookie,401,"")
	identity(b.id,ctxA,b.cookie,200,userB)
	discover(ctxA,b.cookie,1,b.id)
	_,res=request("GET","me","","","","",nil,ctxA,b.cookie)
	gateExpect(t,res,401,"invalid_session")
	_,res=request("GET","me",b.id,"","","",nil,ctxA,b.cookie,b.cookie)
	gateExpect(t,res,401,"invalid_session")
	_,res=request("GET","me",b.id,"","",b.cookie.Value,nil,ctxA,b.cookie)
	gateExpect(t,res,400,"ambiguous_session_transport")
	_,res=request("GET","auth/browser-sessions","","discover","https://evil.example.invalid","",nil,ctxA,b.cookie)
	gateExpect(t,res,403,"invalid_request_origin")
	for _,badOrigin:=range []string{"","null","https://evil.example.invalid"}{
		_,res=request("POST","auth/logout",b.id,"",badOrigin,"",nil,ctxA,b.cookie)
		gateExpect(t,res,403,"invalid_request_origin")
	}
	// Stale expected identity must not execute a mutation using B's cookie.
	_,res=request("POST","auth/logout",a2.id,"",origin,"",nil,ctxA,b.cookie)
	gateExpect(t,res,401,"invalid_session")
	identity(b.id,ctxA,b.cookie,200,userB)
	w,res:=request("POST","auth/logout",b.id,"",origin,"",nil,ctxA,b.cookie)
	gateExpect(t,res,200,"logged_out")
	if find(w,name)!=nil{t.Fatal("logout response must not overwrite newer credential")}
	identity(b.id,ctxA,b.cookie,401,"")
	discover(ctxA,b.cookie,0,"")
	identity(other.id,ctxOther,other.cookie,200,userA)

	// Same established context, two concurrent authentications. Regardless of
	// HTTP response ordering, only the committed binding may authorize.
	type result struct{w *httptest.ResponseRecorder; res gateResponse; user string}
	results:=make(chan result,2)
	go func(){w,r:=loginRequest(emailA,passwordA,false,ctxA);results<-result{w,r,userA}}()
	go func(){w,r:=loginRequest(emailB,passwordB,false,ctxA);results<-result{w,r,userB}}()
	first,second:=<-results,<-results
	accepted:=0
	for _,v:=range []result{first,second}{
		s:=readLogin(v.w,v.res,false)
		_,r:=request("GET","me",s.id,"","","",nil,ctxA,s.cookie)
		if r.code==200{accepted++;if gateString(t,r.body,"id")!=v.user{t.Fatal("cross-identity result")}}else{gateExpect(t,r,401,"invalid_session")}
	}
	if accepted!=1{t.Fatal("established browser context must have exactly one active credential")}
	identity(other.id,ctxOther,other.cookie,200,userA)
}

func TestSessionCookiePolicy(t *testing.T) {
	for _,tc:=range []struct{origin,name string;secure,ok bool}{
		{"https://app.example.invalid","__Host-bdspro-session",true,true},
		{"http://localhost:3000","bdspro-local-session",false,true},
		{"http://127.0.0.1:3000","bdspro-local-session",false,true},
		{"http://app.example.invalid","",false,false},
		{"","",false,false},
	}{
		a:=&authService{frontendURL:tc.origin}
		n,secure,ok:=a.sessionCookiePolicy()
		if n!=tc.name||secure!=tc.secure||ok!=tc.ok{t.Fatal("unexpected cookie origin policy")}
	}
	for _,id:=range []string{"","0","-1","+1","01","1.0","9223372036854775808"}{if validSessionSelector(id){t.Fatal("invalid expected session accepted")}}
	if !validSessionSelector("9223372036854775807"){t.Fatal("valid session rejected")}
}
