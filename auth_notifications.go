package main

import (
	"context"
	"log"
	"net"
	"net/http"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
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

// Only fixed catalog keys supplied by credential/account handlers are used here.
func (a *authService) notifyAccountChange(ctx context.Context, email, kind string) {
	if err := a.mail.Send(ctx, renderMail(ctx, kind, email, mailTemplateData{})); err != nil {
		log.Print("account change notification delivery failed")
	}
}

const signInBrowserLifetime = 90 * 24 * time.Hour

// This cookie is recognition metadata only. It cannot authenticate requests,
// restore sessions, satisfy MFA or authorize any account operation.
func (a *authService) signInBrowser(r *http.Request) (name, token string, hash []byte, secure bool, err error) {
	if !cookieSession(r).issue { return }
	_, secure, ok := a.sessionCookiePolicy()
	if !ok { return }
	name = "bdspro-local-browser"
	if secure { name = "__Host-bdspro-browser" }
	// Reject ambiguity; duplicate cookie names are not recognition evidence.
	count := 0
	for _, c := range r.Cookies() {
		if c.Name == name { count++; token = c.Value }
	}
	if count == 1 {
		if value, valid := tokenHash(token); valid {
			hash = value
			return
		}
	}
	token, err = newToken()
	if err == nil { hash, _ = tokenHash(token) }
	return
}

// Called only after committed session issuance. Recognition/delivery failure
// must never turn a committed successful login into an authentication failure.
// The account lock serializes recognition with login and account deletion.
// SMTP is deliberately outside the transaction.
func (a *authService) notifyLogin(w http.ResponseWriter, r *http.Request, user userResponse, issued db.Session, accountEvent string) {
	name, token, hash, secure, err := a.signInBrowser(r)
	if err != nil { log.Printf("sign-in browser token generation failed session_id=%d", issued.ID) }
	var notify bool
	err = a.emailTx(r.Context(), user.Email, func(ctx context.Context, tx pgx.Tx) error {
		var err error
		notify, err = db.New(tx).RecordSignInBrowser(ctx, db.RecordSignInBrowserParams{
			UserID: user.ID, SessionID: issued.ID, Email: user.Email, BrowserHash: hash,
		})
		return err
	})
	if err != nil {
		log.Printf("sign-in recognition failed session_id=%d: %v", issued.ID, databaseError(err))
		// A concurrent revoke/deletion may have won. Do not issue recognition
		// or send a stale email when the current identity cannot be confirmed.
		return
	}
	if name != "" && len(hash) == 32 {
		http.SetCookie(w, &http.Cookie{Name: name, Value: token, Path: "/", HttpOnly: true,
			Secure: secure, SameSite: http.SameSiteStrictMode, MaxAge: int(signInBrowserLifetime.Seconds()),
			Expires: time.Now().Add(signInBrowserLifetime).UTC()})
	}
	// One email at most per login. Welcome belongs to account creation;
	// unfamiliar-browser alerts take precedence over a routine link notice.
	if accountEvent == "welcome" {
		a.notifyWelcome(r.Context(), user.Email)
		return
	}
	if notify {
		if err := a.mail.Send(r.Context(), signInMessage(r, user.Email, issued.AuthMethod, a.frontendURL, issued.AuthenticatedAt.Time)); err != nil {
			log.Printf("sign-in notification delivery failed session_id=%d", issued.ID)
		}
		return
	}
	if accountEvent == "google_connected" {
		a.notifyAccountChange(r.Context(), user.Email, accountEvent)
	}
}
