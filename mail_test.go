package main

import (
	"context"
	"os"
	"testing"
)

func TestSendMail(t *testing.T) {
	to := os.Getenv("MAIL_TEST_TO")
	if to == "" {
		t.Skip("MAIL_TEST_TO is not configured")
	}

	cfg, err := loadConfig()
	if err != nil {
		t.Fatal(err)
	}

	m := &mailer{
		cfg: cfg.SMTP,
	}

	err = m.Send(context.Background(), mailMessage{
		To:      to,
		Subject: "BDSPro - Kiểm tra gửi email",
		Body:    "Hệ thống gửi email của BDSPro đang hoạt động.",
	})
	if err != nil {
		t.Fatal("SMTP delivery failed")
	}
}
