package main

import (
	"context"
	"fmt"
	"log"
	"net"
	"net/http"
	"time"
)

func welcomeMessage(email, frontendURL string) mailMessage {
	return mailMessage{
		To: email,
		Subject: "Welcome to BDSPro",
		Body: "Your BDSPro account has been created successfully.\n\n"+
			"Sign in and complete your profile to get started:\n"+frontendURL+
			"\n\nIf you did not create this account, contact BDSPro support.",
	}
}

// RemoteAddr identifies the immediate peer only. Never trust forwarding
// headers without a configured trusted proxy. No guessed city or device ID.
func signInMessage(r *http.Request, email, method, frontendURL string, issuedAt time.Time) mailMessage {
	peer := "Unavailable"
	if host, _, err := net.SplitHostPort(r.RemoteAddr); err == nil {
		if ip := net.ParseIP(host); ip != nil { peer = ip.String() }
	}
	agent := sessionParams(r, 0, nil, issuedAt, method).UserAgent
	if agent == "" { agent = "Unavailable" }
	return mailMessage{
		To: email,
		Subject: "Review new sign-in activity",
		Body: fmt.Sprintf("We detected a new sign-in for your BDSPro account. If this was you, no further action is needed.\n\nAccount: %s\nDate and time (UTC): %s\nConnection IP (server-observed peer): %s\nApplication (reported User-Agent): %s\nSign-in method: %s\n\nDon't recognize this sign-in?\nOpen BDSPro, choose Forgot password, and review your active sessions:\n%s\n", email, issuedAt.UTC().Format(time.RFC3339), peer, agent, method, frontendURL),
	}
}

func (a *authService) notifyWelcome(ctx context.Context, email string) {
	if err := a.mail.Send(ctx, welcomeMessage(email, a.frontendURL)); err != nil {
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
