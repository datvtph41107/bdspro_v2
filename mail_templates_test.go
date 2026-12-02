package main

import (
	"context"
	"strings"
	"testing"
)
func TestMailLanguagePreference(t *testing.T){
	for _,c:=range []struct{header,want string}{{"vi-VN,en;q=0.8","vi"},{"en;q=0.4,vi;q=0.9","vi"},{"vi;q=0,en;q=1","en"},{"ja","en"},{"vi;q=NaN","en"}} {
		if got:=resolveMailLocale(c.header);got!=c.want {t.Errorf("locale %q: %q",c.header,got)}
	}
}
func TestMailResourceRender(t *testing.T){
	r,err:=loadMailRenderer();if err!=nil{t.Fatal(err)}
	for _,locale:=range []string{"en","vi"}{
		ctx:=context.WithValue(context.Background(),mailLocaleKey{},locale)
		for kind:=range r.entries[locale]{
			d:=mailTemplateData{Minutes:10,Account:"<script>alert(1)</script>",Agent:"<img src=x>",Date:"2026-12-01T03:49:00Z",Method:"google"}
			switch kind {case "registration","email_verify","email_authorize","password_reset","welcome","sign_in":d.Link="https://example.invalid/auth#token=demo&email=a%40b.test"}
			if kind=="registration"||kind=="code"{d.Code="123456"}
			msg:=renderMail(ctx,kind,"test@example.invalid",d)
			if msg.renderErr!=nil||msg.Subject==""||msg.Body==""||msg.HTML==""||msg.Language!=locale{t.Fatalf("%s/%s render failed: %v",locale,kind,msg.renderErr)}
			if strings.Contains(msg.HTML,"<script>")||strings.Contains(msg.HTML,"<img src=x>")||strings.Contains(msg.HTML,"ZgotmplZ"){t.Fatal("unsafe HTML rendering")}
			if d.Link!=""&&(!strings.Contains(msg.Body,d.Link)||!strings.Contains(msg.HTML,"&amp;email=")){t.Fatal("link lost")}
		}
	}
	if msg:=renderMail(context.Background(),"password_reset","x",mailTemplateData{Link:"javascript:alert(1)",Minutes:30});msg.renderErr==nil{t.Fatal("unsafe link accepted")}
}
