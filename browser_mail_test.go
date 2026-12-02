package main

import (
	"bytes"
	"fmt"
	"html"
	"io"
	"mime"
	"mime/multipart"
	"net"
	"net/http"
	"net/mail"
	"net/textproto"
	"net/url"
	"strings"
	"sync"
	"testing"
	"time"
)

// A bounded, loopback-only SMTP sink for the disposable browser gate.
// It accepts only exact synthetic recipients; it never relays mail.
type browserMailbox struct {
	mu sync.Mutex
	links map[string]string
	alerts map[string]int
	allowed map[string]bool
}

func startBrowserMailbox(t *testing.T, recipients ...string) (*browserMailbox,smtpConfig) {
	t.Helper()
	listener,err:=net.Listen("tcp","127.0.0.1:0")
	if err!=nil { t.Fatal("start disposable SMTP sink") }
	box:=&browserMailbox{links:make(map[string]string),alerts:make(map[string]int),allowed:make(map[string]bool)}
	for _,address:=range recipients { box.allowed[address]=true }
	done:=make(chan struct{})
	go func(){
		defer close(done)
		for {
			conn,err:=listener.Accept()
			if err!=nil { return }
			box.receive(conn)
		}
	}()
	t.Cleanup(func(){ _=listener.Close(); <-done })
	_,port,err:=net.SplitHostPort(listener.Addr().String())
	if err!=nil { t.Fatal("SMTP sink address") }
	return box,smtpConfig{Host:"127.0.0.1",Port:port,From:"bdspro-gate@example.invalid",TLSMode:"none",Timeout:3*time.Second}
}

func (b *browserMailbox) receive(conn net.Conn) {
	defer conn.Close()
	_ = conn.SetDeadline(time.Now().Add(4*time.Second))
	c:=textproto.NewConn(conn)
	if c.PrintfLine("220 disposable SMTP sink")!=nil { return }
	recipient:=""
	sender:=false
	for n:=0;n<16;n++ {
		line,err:=c.ReadLine()
		if err!=nil || len(line)>1024 { return }
		upper:=strings.ToUpper(line)
		switch {
		case strings.HasPrefix(upper,"EHLO "),strings.HasPrefix(upper,"HELO "):
			err=c.PrintfLine("250 localhost")
		case strings.HasPrefix(upper,"MAIL FROM:"):
			sender=line=="MAIL FROM:<bdspro-gate@example.invalid>"
			recipient=""
			if sender { err=c.PrintfLine("250 OK") } else { err=c.PrintfLine("550 rejected sender") }
		case strings.HasPrefix(upper,"RCPT TO:"):
			address:=strings.TrimPrefix(line,"RCPT TO:<")
			address=strings.TrimSuffix(address,">")
			if sender && recipient=="" && b.allowed[address] {
				recipient=address
				err=c.PrintfLine("250 OK")
			} else { err=c.PrintfLine("550 rejected recipient") }
		case upper=="DATA" && recipient!="":
			if c.PrintfLine("354 End with dot")!=nil { return }
			data,readErr:=io.ReadAll(io.LimitReader(c.DotReader(),64*1024+1))
			if readErr!=nil || len(data)>64*1024 { return }
			if !b.capture(recipient,data) { err=c.PrintfLine("554 rejected message") } else { err=c.PrintfLine("250 stored") }
			recipient=""
			sender=false
		case upper=="QUIT":
			_=c.PrintfLine("221 Bye")
			return
		default:
			err=c.PrintfLine("500 unsupported")
		}
		if err!=nil { return }
	}
}

func (b *browserMailbox) capture(recipient string, data []byte) bool {
	msg,err:=mail.ReadMessage(bytes.NewReader(data))
	if err!=nil || msg.Header.Get("To")!=recipient { return false }
	subject,err:=new(mime.WordDecoder).DecodeHeader(msg.Header.Get("Subject"))
	if err!=nil { return false }
	switch subject {
	case "BDSPro - Verify your new email", "BDSPro - Confirm your current email", "BDSPro - Verify your account", "BDSPro - Xác minh email mới", "BDSPro - Xác nhận email hiện tại", "BDSPro - Xác minh tài khoản":
		path:="/auth/email/change/verify"
		if subject=="BDSPro - Confirm your current email" || subject=="BDSPro - Xác nhận email hiện tại" { path="/auth/email/change/authorize" }
		if subject=="BDSPro - Verify your account" || subject=="BDSPro - Xác minh tài khoản" { path="/auth/register/verify" }
		kind,params,err:=mime.ParseMediaType(msg.Header.Get("Content-Type"))
		if err!=nil || kind!="multipart/alternative" { return false }
		reader:=multipart.NewReader(msg.Body,params["boundary"])
		var plain,bodyHTML string
		for i:=0;i<2;i++ {
			part,err:=reader.NextPart()
			if err!=nil { return false }
			body,err:=io.ReadAll(io.LimitReader(part,32*1024+1))
			_=part.Close()
			if err!=nil || len(body)>32*1024 { return false }
			switch {
			case strings.HasPrefix(part.Header.Get("Content-Type"),"text/plain"): plain=string(body)
			case strings.HasPrefix(part.Header.Get("Content-Type"),"text/html"): bodyHTML=string(body)
			default:return false
			}
		}
		if _,err:=reader.NextPart();err!=io.EOF { return false }
		for _,line:=range strings.Split(plain,"\n") {
			link:=strings.TrimSpace(line)
			u,err:=url.Parse(link)
			if err!=nil || u.Scheme!="https" || u.Hostname()!="127.0.0.1" || u.Path!=path { continue }
			values,err:=url.ParseQuery(u.Fragment)
			if err!=nil { return false }
			if path=="/auth/register/verify" {
				if values.Get("email")!=recipient || values.Get("session")!="" { return false }
			} else {
				if !validSessionSelector(values.Get("session")) { return false }
				if path=="/auth/email/change/verify" && values.Get("email")!=recipient { return false }
				if path=="/auth/email/change/authorize" && values.Get("email")!="" { return false }
			}
			if _,ok:=tokenHash(values.Get("token"));!ok { return false }
			if !strings.Contains(bodyHTML,html.EscapeString(link)) { return false }
			b.mu.Lock()
			b.links[recipient+"|"+path]=link
			b.mu.Unlock()
			return true
		}
		return false
	case "BDSPro security alert: email updated", "Cảnh báo BDSPro: Đã đổi email":
		b.mu.Lock()
		b.alerts[recipient]++
		b.mu.Unlock()
		return true
	default:
		// Welcome/sign-in notifications are accepted for synthetic recipients
		// but not retained by this focused gate.
		return true
	}
}

// Test-only mailbox page on the separate local HTTPS origin.
func (b *browserMailbox) serveLink(w http.ResponseWriter,r *http.Request,origin string) {
	recipient:=r.URL.Query().Get("recipient")
	path,label:="/auth/email/change/verify","Verify Email"
	if r.URL.Query().Get("kind")=="authorize" {
		path,label="/auth/email/change/authorize","Continue email change"
	} else if r.URL.Query().Get("kind")=="registration" {
		path="/auth/register/verify"
	}
	b.mu.Lock()
	link:=b.links[recipient+"|"+path]
	b.mu.Unlock()
	if r.Method!=http.MethodGet || !b.allowed[recipient] || !strings.HasPrefix(link,origin+path+"#") {
		w.WriteHeader(http.StatusNotFound); return
	}
	w.Header().Set("Content-Type","text/html; charset=utf-8")
	w.Header().Set("Cache-Control","no-store")
	w.Header().Set("Referrer-Policy","no-referrer")
	_,_=fmt.Fprintf(w,"<!doctype html><title>Disposable mailbox</title><a href=\"%s\">%s</a>",html.EscapeString(link),html.EscapeString(label))
}

func (b *browserMailbox) receivedAlerts(oldEmail,newEmail string) bool {
	b.mu.Lock()
	defer b.mu.Unlock()
	return b.alerts[oldEmail]==1 && b.alerts[newEmail]==1
}
