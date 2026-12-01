package main

import (
	"strings"
	"testing"
)

func TestAuthEnvironmentContract(t *testing.T) {
	deployed := config{
		Environment: "dev",
		Addr: "127.0.0.1:8080",
		FrontendURL: "https://dev.example.invalid",
		SMTP: smtpConfig{TLSMode:"implicit",Username:"fixture",Password:"fixture"},
		Google: googleConfig{ClientID:"fixture",ClientSecret:"fixture",RedirectURI:"https://dev.example.invalid/auth/google/callback"},
	}
	local := config{Environment:"local",Addr:"127.0.0.1:8080",FrontendURL:"http://localhost:3000",SMTP:smtpConfig{TLSMode:"none"}}
	cases := []struct{
		name string
		cfg config
		explicit bool
		want string
	}{
		{"local without providers",local,false,""},
		{"deployed valid",deployed,true,""},
		{"production valid",func()config{c:=deployed;c.Environment="production";return c}(),true,""},
		{"unknown mode",func()config{c:=deployed;c.Environment="staging";return c}(),true,"APP_ENV"},
		{"missing explicit frontend",deployed,false,"HTTPS FRONTEND_URL"},
		{"loopback frontend",func()config{c:=deployed;c.FrontendURL="https://localhost";c.Google.RedirectURI=c.FrontendURL+"/auth/google/callback";return c}(),true,"must not be loopback"},
		{"public backend bind",func()config{c:=deployed;c.Addr="0.0.0.0:8080";return c}(),true,"loopback IP"},
		{"HTTP frontend",func()config{c:=deployed;c.FrontendURL="http://dev.example.invalid";c.Google.RedirectURI=c.FrontendURL+"/auth/google/callback";return c}(),true,"HTTPS FRONTEND_URL"},
		{"plaintext SMTP",func()config{c:=deployed;c.SMTP.TLSMode="none";return c}(),true,"implicit TLS SMTP"},
		{"missing SMTP auth",func()config{c:=deployed;c.SMTP.Password="";return c}(),true,"implicit TLS SMTP"},
		{"missing Google",func()config{c:=deployed;c.Google=googleConfig{};return c}(),true,"Google OAuth configuration"},
		{"callback wrong host",func()config{c:=deployed;c.Google.RedirectURI="https://other.example.invalid/auth/google/callback";return c}(),true,"GOOGLE_REDIRECT_URI"},
		{"callback wrong path",func()config{c:=deployed;c.Google.RedirectURI=c.FrontendURL+"/callback";return c}(),true,"GOOGLE_REDIRECT_URI"},
		{"local callback mismatch",func()config{c:=local;c.Google=deployed.Google;return c}(),true,"GOOGLE_REDIRECT_URI"},
		{"local callback valid",func()config{c:=local;c.Google=deployed.Google;c.Google.RedirectURI=c.FrontendURL+"/auth/google/callback";return c}(),true,""},
	}
	for _,tc:=range cases {
		t.Run(tc.name,func(t *testing.T){
			err:=validateAuthEnvironment(tc.cfg,tc.explicit)
			if tc.want=="" {
				if err!=nil {t.Fatal(err)}
				return
			}
			if err==nil || !strings.Contains(err.Error(),tc.want) {t.Fatalf("expected safe configuration error containing %q; got %v",tc.want,err)}
		})
	}
}
