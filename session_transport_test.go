package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"strings"
	"strconv"
)

func testBrowserSessionTransport(t *testing.T,router http.Handler,emailA,passwordA,emailB,passwordB,userA,userB string) {
	t.Helper()
	const origin="https://app.example.invalid"
	request:=func(method,path,selector,transport,requestOrigin,bearer string,body any,cookies ...*http.Cookie) (*httptest.ResponseRecorder,gateResponse) {
		var data []byte
		if body!=nil { data,_=json.Marshal(body) }
		r:=httptest.NewRequest(method,"/api/v1/"+path,bytes.NewReader(data))
		if body!=nil { r.Header.Set("Content-Type","application/json") }
		if selector!="" { r.Header.Set(sessionSelectorHeader,selector) }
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
	login:=func(email,password string,remember bool)(string,*http.Cookie) {
		t.Helper()
		w,res:=request("POST","auth/login","","cookie",origin,"",map[string]any{"email":email,"password":password,"staySignedIn":remember})
		gateExpect(t,res,200,"")
		if res.body["transport"]!="cookie" || res.body["accessToken"]!=nil || res.body["tokenType"]!=nil { t.Fatal("cookie login leaked bearer or missing transport") }
		session,ok:=res.body["session"].(map[string]any)
		if !ok { t.Fatal("missing session metadata") }
		id:=gateString(t,session,"id")
		cookies:=w.Result().Cookies()
		if len(cookies)!=1 { t.Fatal("expected one credential cookie") }
		c:=cookies[0]
		if c.Name!="__Host-bdspro-session-"+id || !c.HttpOnly || !c.Secure || c.Path!="/" || c.Domain!="" || c.SameSite!=http.SameSiteStrictMode { t.Fatal("unsafe cookie flags") }
		if remember && (c.MaxAge<=0 || c.Expires.IsZero()) { t.Fatal("remembered cookie missing deadline") }
		if !remember && (c.MaxAge!=0 || !c.Expires.IsZero()) { t.Fatal("short cookie is persistent") }
		if strings.Contains(w.Body.String(),c.Value) { t.Fatal("raw cookie token in JSON") }
		return id,c
	}
	selectorA,ca:=login(emailA,passwordA,false)
	selectorB,cb:=login(emailB,passwordB,true)
	_,res:=request("GET","me","","","","",nil,ca,cb)
	gateExpect(t,res,401,"invalid_session")
	_,res=request("GET","auth/browser-sessions","","","","",nil,ca,cb)
	gateExpect(t,res,400,"invalid_session_transport")
	_,res=request("GET","auth/browser-sessions","","discover","https://evil.example.invalid","",nil,ca,cb)
	gateExpect(t,res,403,"invalid_request_origin")
	wDiscovery,res:=request("GET","auth/browser-sessions","","discover",origin,"",nil,ca,cb)
	gateExpect(t,res,200,"")
	list,ok:=res.body["sessions"].([]any)
	if !ok || len(list)!=2 || strings.Contains(wDiscovery.Body.String(),ca.Value) || strings.Contains(wDiscovery.Body.String(),cb.Value) { t.Fatal("invalid browser session discovery") }
	_,res=request("GET","auth/browser-sessions","","discover",origin,"",nil,ca,ca,cb)
	gateExpect(t,res,200,"")
	list,ok=res.body["sessions"].([]any)
	if !ok || len(list)!=1 || list[0].(map[string]any)["id"]!=selectorB { t.Fatal("ambiguous cookie discovered") }
	_,res=request("GET","me",selectorA,"","","",nil,ca,cb)
	gateExpect(t,res,200,"")
	if gateString(t,res.body,"id")!=userA { t.Fatal("cookie selector A crossed identity") }
	_,res=request("GET","me",selectorB,"","","",nil,ca,cb)
	gateExpect(t,res,200,"")
	if gateString(t,res.body,"id")!=userB { t.Fatal("cookie selector B crossed identity") }
	_,res=request("GET","me",selectorA,"","","",nil,cb)
	gateExpect(t,res,401,"invalid_session")
	_,res=request("GET","me",selectorA,"","","",nil,ca,ca)
	gateExpect(t,res,401,"invalid_session")
	_,res=request("GET","me",selectorA,"","",ca.Value,nil,ca)
	gateExpect(t,res,400,"ambiguous_session_transport")
	for _,badOrigin:=range []string{"","null","https://evil.example.invalid","https://app.example.invalid.evil.test"} {
		_,res=request("POST","auth/logout",selectorA,"",badOrigin,"",nil,ca,cb)
		gateExpect(t,res,403,"invalid_request_origin")
	}
	_,res=request("POST","auth/login","","cookie","https://evil.example.invalid","",map[string]string{"email":emailA,"password":passwordA})
	gateExpect(t,res,403,"invalid_request_origin")
	_,res=request("GET","me",selectorA,"","","",nil,ca)
	gateExpect(t,res,200,"")
	w,res:=request("POST","auth/logout",selectorA,"",origin,"",nil,ca,cb)
	gateExpect(t,res,200,"logged_out")
	deleted:=w.Result().Cookies()
	if len(deleted)!=1 || deleted[0].Name!=ca.Name || deleted[0].MaxAge>=0 { t.Fatal("logout did not clear selected cookie") }
	_,res=request("GET","me",selectorA,"","","",nil,ca,cb)
	gateExpect(t,res,401,"invalid_session")
	_,res=request("GET","me",selectorB,"","","",nil,ca,cb)
	gateExpect(t,res,200,"")
	if gateString(t,res.body,"id")!=userB { t.Fatal("logout changed other account") }
	w,res=request("POST","me/sessions/revoke-all",selectorB,"",origin,"",nil,ca,cb)
	gateExpect(t,res,200,"sessions_revoked")
	deleted=w.Result().Cookies()
	if len(deleted)!=1 || deleted[0].Name!=cb.Name || deleted[0].MaxAge>=0 { t.Fatal("revoke-all did not clear selected cookie") }
	_,res=request("GET","auth/session",selectorB,"","","",nil,cb)
	gateExpect(t,res,401,"invalid_session")
	_,res=request("GET","auth/browser-sessions","","discover",origin,"",nil,ca,cb)
	gateExpect(t,res,200,"")
	list,ok=res.body["sessions"].([]any)
	if !ok || len(list)!=0 { t.Fatal("revoked session discovered") }
	// Stale cookies must not permanently block fresh login after the cap.
	stale:=[]*http.Cookie{ca,cb}
	for i:=0;i<browserSessionLimit-2;i++ {
		stale=append(stale,&http.Cookie{Name:"__Host-bdspro-session-"+strconv.Itoa(900000+i),Value:"invalid"})
	}
	w,res=request("POST","auth/login","","cookie",origin,"",map[string]any{"email":emailA,"password":passwordA},stale...)
	gateExpect(t,res,200,"")
	var removed,issued int
	for _,c:=range w.Result().Cookies() { if c.MaxAge<0 { removed++ } else { issued++ } }
	if removed!=browserSessionLimit || issued!=1 { t.Fatal("stale cookie admission did not reclaim ended cookies") }
}

func TestSessionCookiePolicy(t *testing.T) {
	for _,tc:=range []struct{origin,prefix string;secure,ok bool}{
		{"https://app.example.invalid","__Host-bdspro-session-",true,true},
		{"http://localhost:3000","bdspro-local-session-",false,true},
		{"http://127.0.0.1:3000","bdspro-local-session-",false,true},
		{"http://app.example.invalid","",false,false},
		{"","",false,false},
	}{
		a:=&authService{frontendURL:tc.origin}
		p,secure,ok:=a.sessionCookiePolicy()
		if p!=tc.prefix || secure!=tc.secure || ok!=tc.ok { t.Fatal("unexpected cookie origin policy") }
	}
	for _,id:=range []string{"","0","-1","+1","01","1.0","9223372036854775808"} {
		if validSessionSelector(id) { t.Fatal("invalid selector accepted") }
	}
	if !validSessionSelector("9223372036854775807") { t.Fatal("valid selector rejected") }
}
