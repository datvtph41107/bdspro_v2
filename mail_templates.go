package main

import (
	"bytes"
	"context"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	htmltemplate "html/template"
	"io"
	"net/url"
	"strings"
	"sync"
	texttemplate "text/template"
)

//go:embed resources/lang/*.json resources/templates/mail/*
var mailResources embed.FS

type mailCopy struct { Subject,Title,Intro,Action,Notice string }
type mailCommon struct { Footer,LinkHint,Account,Date,IP,Agent,Method,Unknown string }
type mailCatalog struct { Common mailCommon; Messages map[string]mailCopy }
type mailDetail struct { Label,Value string }
type mailTemplateData struct {
	Code, Link string
	Minutes int
	Account, Date, IP, Agent, Method string
}
type mailPage struct {
	Locale,Title,Intro,Action,Notice,Footer,LinkHint,Code,Link string
	Details []mailDetail
}
type compiledMailCopy struct { copy mailCopy; notice *texttemplate.Template }
type mailRenderer struct {
	html *htmltemplate.Template
	plain *texttemplate.Template
	catalogs map[string]mailCatalog
	entries map[string]map[string]compiledMailCopy
}

var loadMailRenderer = sync.OnceValues(func()(*mailRenderer,error){
	html,err:=htmltemplate.ParseFS(mailResources,"resources/templates/mail/layout.html");if err!=nil{return nil,err}
	plain,err:=texttemplate.ParseFS(mailResources,"resources/templates/mail/layout.txt");if err!=nil{return nil,err}
	r:=&mailRenderer{html:html,plain:plain,catalogs:make(map[string]mailCatalog),entries:make(map[string]map[string]compiledMailCopy)}
	for _,locale:=range []string{"en","vi"} {
		raw,err:=mailResources.ReadFile("resources/lang/"+locale+".json");if err!=nil{return nil,err}
		var catalog mailCatalog
		decoder:=json.NewDecoder(bytes.NewReader(raw));decoder.DisallowUnknownFields()
		if err:=decoder.Decode(&catalog);err!=nil{return nil,err}
		if err := decoder.Decode(new(any)); !errors.Is(err, io.EOF) {
			return nil, fmt.Errorf("trailing mail resource data: %s", locale)
		}
		if catalog.Common.Footer==""||catalog.Common.LinkHint==""||catalog.Common.Account==""||catalog.Common.Date==""||catalog.Common.IP==""||catalog.Common.Agent==""||catalog.Common.Method==""||catalog.Common.Unknown=="" {return nil,fmt.Errorf("incomplete common mail resource: %s",locale)}
		r.catalogs[locale]=catalog;r.entries[locale]=make(map[string]compiledMailCopy)
		for _,kind:=range []string{"registration","password_reset","email_verify","email_authorize","welcome","sign_in","password_changed","email_changed","mfa_enabled","mfa_disabled","recovery_replaced","google_connected","google_disconnected","account_deleted","code"}{
			c,ok:=catalog.Messages[kind]
			if !ok||c.Subject==""||c.Title==""||c.Intro==""||c.Notice==""||strings.ContainsAny(c.Subject,"\r\n"){return nil,fmt.Errorf("invalid mail resource: %s/%s",locale,kind)}
			notice,err:=texttemplate.New("notice").Option("missingkey=error").Parse(c.Notice);if err!=nil{return nil,err}
			var sample bytes.Buffer
			if err:=notice.Execute(&sample,mailTemplateData{Minutes:10});err!=nil{return nil,err}
			r.entries[locale][kind]=compiledMailCopy{copy:c,notice:notice}
		}
		if len(catalog.Messages) != len(r.entries[locale]) {
			return nil, fmt.Errorf("unexpected mail resource entries: %s", locale)
		}
	}
	// Exercise contextual escaping before accepting requests.
	var sample bytes.Buffer
	page := mailPage{Locale:"en", Link:"https://example.invalid", Title:"Sample", Code:"123456", Details:[]mailDetail{{Label:"Example", Value:"Example"}}}
	if err := r.html.ExecuteTemplate(&sample, "layout.html", page); err != nil { return nil, err }
	sample.Reset()
	if err := r.plain.ExecuteTemplate(&sample, "layout.txt", page); err != nil { return nil, err }
	return r,nil
})
func renderMail(ctx context.Context, kind,to string,data mailTemplateData) mailMessage {
	msg:=mailMessage{To:to,Language:mailLocale(ctx)}
	r,err:=loadMailRenderer()
	if err!=nil {msg.renderErr=err;return msg}
	entry,ok:=r.entries[msg.Language][kind]
	if !ok {msg.renderErr=errors.New("unknown mail template");return msg}
	if entry.copy.Action != "" && data.Link == "" {
		msg.renderErr = errors.New("missing mail link")
		return msg
	}
	if (kind == "registration" || kind == "code") && data.Code == "" {
		msg.renderErr = errors.New("missing mail code")
		return msg
	}
	if data.Link!="" {
		u,err:=url.Parse(data.Link)
		if err!=nil||u.Hostname()==""||u.User!=nil||(u.Scheme!="https"&&u.Scheme!="http")||entry.copy.Action=="" {msg.renderErr=errors.New("invalid mail link");return msg}
	}
	if (kind=="registration"||kind=="password_reset"||kind=="email_verify"||kind=="email_authorize"||kind=="code")&&data.Minutes<=0 {msg.renderErr=errors.New("invalid mail lifetime");return msg}
	var notice,plain,html bytes.Buffer
	if err:=entry.notice.Execute(&notice,data);err!=nil {msg.renderErr=err;return msg}
	common:=r.catalogs[msg.Language].Common
	page:=mailPage{Locale:msg.Language,Title:entry.copy.Title,Intro:entry.copy.Intro,Action:entry.copy.Action,Notice:notice.String(),Footer:common.Footer,LinkHint:common.LinkHint,Code:data.Code,Link:data.Link}
	if kind=="sign_in" {
		orUnknown:=func(s string)string{if s=="" {return common.Unknown};return s}
		page.Details=[]mailDetail{{common.Account,data.Account},{common.Date,data.Date},{common.IP,orUnknown(data.IP)},{common.Agent,orUnknown(data.Agent)},{common.Method,data.Method}}
	}
	if err:=r.plain.ExecuteTemplate(&plain,"layout.txt",page);err!=nil {msg.renderErr=err;return msg}
	if err:=r.html.ExecuteTemplate(&html,"layout.html",page);err!=nil {msg.renderErr=err;return msg}
	msg.Subject,msg.Body,msg.HTML=entry.copy.Subject,plain.String(),html.String()
	return msg
}
