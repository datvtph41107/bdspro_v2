package main

import (
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"mime"
	"mime/multipart"
	"mime/quotedprintable"
	"net"
	"net/mail"
	"net/smtp"
	"net/textproto"
	"strings"
)

type mailMessage struct {
	To      string
	Subject string
	Body    string
	HTML    string
	Language string
	renderErr error
}

type mailer struct {
	cfg smtpConfig
}

func (m *mailer) Send(ctx context.Context, msg mailMessage) error {
	if msg.renderErr != nil { return fmt.Errorf("render email: %w", msg.renderErr) }
	if msg.Language != "" && msg.Language != "en" && msg.Language != "vi" { return errors.New("invalid mail language") }
	recipient, err := mail.ParseAddress(msg.To)
	if err != nil || recipient.Address != msg.To ||
		strings.ContainsAny(msg.To, "\r\n") {
		return errors.New("invalid email recipient")
	}

	sender, err := mail.ParseAddress(m.cfg.From)
	if err != nil || sender.Address != m.cfg.From || strings.ContainsAny(m.cfg.From, "\r\n") {
		return errors.New("invalid email sender")
	}
	if strings.TrimSpace(msg.Subject) == "" || strings.ContainsAny(msg.Subject, "\r\n\x00") {
		return errors.New("invalid email subject")
	}

	ctx, cancel := context.WithTimeout(ctx, m.cfg.Timeout)
	defer cancel()

	addr := net.JoinHostPort(m.cfg.Host, m.cfg.Port)

	dialer := &net.Dialer{}
	tlsConfig := &tls.Config{ServerName: m.cfg.Host, MinVersion: tls.VersionTLS12}
	var conn net.Conn
	switch m.cfg.TLSMode {
	case "none":
		ip := net.ParseIP(m.cfg.Host)
		if ip == nil || !ip.IsLoopback() || m.cfg.Username != "" || m.cfg.Password != "" {
			return errors.New("plaintext SMTP requires loopback without credentials")
		}
		conn, err = dialer.DialContext(ctx, "tcp", addr)
	case "starttls":
		conn, err = dialer.DialContext(ctx, "tcp", addr)
	case "implicit":
		tlsDialer := tls.Dialer{NetDialer: dialer, Config: tlsConfig}
		conn, err = tlsDialer.DialContext(ctx, "tcp", addr)
	default:
		return errors.New("invalid SMTP TLS mode")
	}
	if err != nil {
		return fmt.Errorf("connect SMTP: %w", err)
	}
	defer conn.Close()

	deadline, _ := ctx.Deadline()
	if err := conn.SetDeadline(deadline); err != nil {
		return fmt.Errorf("set SMTP deadline: %w", err)
	}

	stop := context.AfterFunc(ctx, func() {
		_ = conn.Close()
	})
	defer stop()

	client, err := smtp.NewClient(conn, m.cfg.Host)
	if err != nil {
		return fmt.Errorf("create SMTP client: %w", err)
	}
	defer client.Close()

	if m.cfg.TLSMode == "starttls" {
		if ok,_:=client.Extension("STARTTLS");!ok { return errors.New("SMTP server does not support required STARTTLS") }
		if err:=client.StartTLS(tlsConfig);err!=nil { return fmt.Errorf("SMTP STARTTLS: %w",err) }
	}
	if m.cfg.TLSMode == "implicit" || m.cfg.TLSMode == "starttls" {
		state, ok := client.TLSConnectionState()
		if !ok || !state.HandshakeComplete {
			return errors.New("SMTP TLS is not established")
		}
		auth := smtp.PlainAuth("", m.cfg.Username, m.cfg.Password, m.cfg.Host)
		if err := client.Auth(auth); err != nil {
			return fmt.Errorf("authenticate SMTP: %w", err)
		}
	}

	if err := client.Mail(sender.Address); err != nil {
		return fmt.Errorf("set SMTP sender: %w", err)
	}

	if err := client.Rcpt(recipient.Address); err != nil {
		return fmt.Errorf("set SMTP recipient: %w", err)
	}

	writer, err := client.Data()
	if err != nil {
		return fmt.Errorf("start SMTP data: %w", err)
	}

	header := "From: " + sender.Address + "\r\n" +
		"To: " + recipient.Address + "\r\n" +
		"Subject: " + mime.QEncoding.Encode("UTF-8", msg.Subject) + "\r\n" +
		"MIME-Version: 1.0\r\n"
	if msg.Language != "" { header += "Content-Language: " + msg.Language + "\r\n" }
	if msg.HTML == "" {
		if _,err:=writer.Write([]byte(header+"Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n"));err!=nil { return fmt.Errorf("write email header: %w",err) }
		body:=quotedprintable.NewWriter(writer)
		if _,err:=body.Write([]byte(msg.Body));err!=nil { return fmt.Errorf("write email body: %w",err) }
		if err:=body.Close();err!=nil { return fmt.Errorf("encode email body: %w",err) }
	} else {
		multi:=multipart.NewWriter(writer)
		if _,err:=writer.Write([]byte(header+"Content-Type: multipart/alternative; boundary=\""+multi.Boundary()+"\"\r\n\r\n"));err!=nil { return fmt.Errorf("write email header: %w",err) }
		for _,part:=range []struct{kind,body string}{{"text/plain",msg.Body},{"text/html",msg.HTML}} {
			h:=make(textproto.MIMEHeader)
			h.Set("Content-Type",part.kind+"; charset=UTF-8")
			h.Set("Content-Transfer-Encoding","quoted-printable")
			w,err:=multi.CreatePart(h)
			if err!=nil { return fmt.Errorf("create email part: %w",err) }
			encoded:=quotedprintable.NewWriter(w)
			if _,err:=encoded.Write([]byte(part.body));err!=nil { return fmt.Errorf("write email part: %w",err) }
			if err:=encoded.Close();err!=nil { return fmt.Errorf("encode email part: %w",err) }
		}
		if err:=multi.Close();err!=nil { return fmt.Errorf("close email parts: %w",err) }
	}

	if err := writer.Close(); err != nil {
		return fmt.Errorf("submit email: %w", err)
	}

	_ = client.Quit()

	return nil
}
