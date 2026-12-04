package main

import (
	"context"
	"log"
	"net"
	"net/http"
	"time"
)

func welcomeMessage(email, frontendURL string) mailMessage {
	return renderMail(context.Background(),"welcome",email,mailTemplateData{Link:frontendURL})
}

// RemoteAddr is the immediate peer, or the validated source set by ingress.
// Never read forwarding headers here. No guessed city or device ID.
func signInMessage(r *http.Request, email, method, frontendURL string, issuedAt time.Time) mailMessage {
	peer := ""
	if host, _, err := net.SplitHostPort(r.RemoteAddr); err == nil {
		if ip := net.ParseIP(host); ip != nil { peer = ip.String() }
	}
	agent := sessionUserAgent(r)
	
	return renderMail(r.Context(),"sign_in",email,mailTemplateData{
		Link:frontendURL,Account:email,Date:issuedAt.UTC().Format(time.RFC3339),IP:peer,Agent:agent,Method:method,
	})
}

func (a *authService) notifyWelcome(ctx context.Context, email string) {
	if err := a.mail.Send(ctx, renderMail(ctx,"welcome",email,mailTemplateData{Link:a.frontendURL})); err != nil {
		log.Print("welcome notification delivery failed")
	}
}

// Only successful session issuance calls this, after the transaction commits.
// Reuse/status/activity do not send a notification. Bound both messages by
// one SMTP timeout; delivery failure never rolls back identity or sessions.
func (a *authService) notifySignIn(ctx context.Context, r *http.Request, email, method string, issuedAt time.Time, created bool) {
	ctx, cancel := context.WithTimeout(ctx, a.mail.cfg.Timeout)
	defer cancel()
	if created { a.notifyWelcome(ctx, email) }
	if err := a.mail.Send(ctx, signInMessage(r, email, method, a.frontendURL, issuedAt)); err != nil {
		log.Print("sign-in notification delivery failed")
	}
}

// Only fixed catalog keys supplied by credential/account handlers are used here.
func (a *authService) notifyAccountChange(ctx context.Context, email, kind string) {
	if err := a.mail.Send(ctx, renderMail(ctx, kind, email, mailTemplateData{})); err != nil {
		log.Print("account change notification delivery failed")
	}
}
