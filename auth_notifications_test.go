package main

import (
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestSignInNotificationMetadata(t *testing.T) {
	r:=httptest.NewRequest("POST","/api/v1/auth/login",nil)
	r.RemoteAddr="[2001:db8::1]:1234"
	r.Header.Set("X-Forwarded-For","203.0.113.99")
	r.Header.Set("User-Agent","Synthetic browser")
	r.Header.Set("Authorization","Bearer secret-test-value")
	msg:=signInMessage(r,"test@example.invalid","google","http://localhost:3000",time.Date(2026,12,1,3,49,0,0,time.UTC))
	for _,want:=range []string{"2001:db8::1","Synthetic browser","2026-12-01T03:49:00Z","google","test@example.invalid"} {
		if !strings.Contains(msg.Body,want) { t.Fatalf("missing activity field %q",want) }
	}
	if strings.Contains(msg.Body,"203.0.113.99") || strings.Contains(msg.Body,"secret-test-value") { t.Fatal("untrusted forwarding header or credential in activity email") }
	if msg.Subject!="Review new sign-in activity" || welcomeMessage(msg.To,"http://localhost:3000").Subject!="Welcome to BDSPro" { t.Fatal("unexpected notification subject") }
}
