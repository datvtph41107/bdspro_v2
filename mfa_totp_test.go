package main

import (
	"bytes"
	"encoding/base32"
	"net/url"
	"testing"
	"time"
)

// RFC 6238 Appendix B publishes 8-digit SHA1 vectors. Six digits are
// the same dynamic truncation reduced modulo 10^6 (the last six digits).
// The key is a public test vector, never a production credential.
func TestTOTPReferenceVectors(t *testing.T) {
	key := []byte("12345678901234567890")
	vectors := []struct {
		unix int64
		code string
	}{
		{59, "287082"},
		{1111111109, "081804"},
		{1111111111, "050471"},
		{1234567890, "005924"},
		{2000000000, "279037"},
		{20000000000, "353130"},
	}
	for _, v := range vectors {
		if got := totpCode(key, v.unix/totpPeriod); got != v.code {
			t.Fatalf("RFC vector at %d does not match", v.unix)
		}
		step, ok := matchTOTP(key, v.code, time.Unix(v.unix, 0))
		if !ok || step != v.unix/totpPeriod {
			t.Fatalf("RFC verification at %d failed", v.unix)
		}
	}
}

func TestTOTPWindowAndInput(t *testing.T) {
	key := []byte("12345678901234567890")
	const step int64 = 41152263
	now := time.Unix(step*totpPeriod+29, 0)
	for _, offset := range []int64{-1, 0, 1} {
		got, ok := matchTOTP(key, totpCode(key, step+offset), now)
		if !ok || got != step+offset {
			t.Fatalf("allowed offset %d rejected", offset)
		}
	}
	for _, offset := range []int64{-2, 2} {
		if _, ok := matchTOTP(key, totpCode(key, step+offset), now); ok {
			t.Fatalf("out-of-window offset %d accepted", offset)
		}
	}
	for _, code := range []string{"", "12345", "1234567", "abcdef", " 12345", "１２３４５６", "12345\n"} {
		if _, ok := matchTOTP(key, code, now); ok {
			t.Fatal("malformed code accepted")
		}
	}
	if _, ok := matchTOTP(key, "000000", now); ok {
		t.Fatal("wrong six-digit code accepted")
	}
	if _, ok := matchTOTP([]byte("09876543210987654321"), totpCode(key, step), now); ok {
		t.Fatal("wrong authenticator secret accepted")
	}
	if _, ok := matchTOTP(nil, "123456", now); ok {
		t.Fatal("empty secret accepted")
	}
	if _, ok := matchTOTP(key, "123456", time.Unix(-1, 0)); ok {
		t.Fatal("pre-epoch time accepted")
	}
	if got, ok := matchTOTP(key, totpCode(key, 0), time.Unix(0, 0)); !ok || got != 0 {
		t.Fatal("epoch counter zero rejected")
	}
}

func TestTOTPSecretAndProvisioning(t *testing.T) {
	first, err := newTOTPSecret()
	if err != nil || len(first) != totpSecretSize {
		t.Fatal("secret generation failed")
	}
	second, err := newTOTPSecret()
	if err != nil || len(second) != totpSecretSize || bytes.Equal(first, second) {
		t.Fatal("independent secret generation failed")
	}
	// The URI is parsed in memory only; do not print it or the secret.
	uri, err := totpProvisioningURI(first, "person+tag@example.invalid")
	if err != nil {
		t.Fatal("provisioning failed")
	}
	u, err := url.Parse(uri)
	if err != nil || u.Scheme != "otpauth" || u.Host != "totp" || u.Path != "/BDSPro:person+tag@example.invalid" {
		t.Fatal("provisioning label is invalid")
	}
	q := u.Query()
	decoded, err := base32.StdEncoding.WithPadding(base32.NoPadding).DecodeString(q.Get("secret"))
	if err != nil || !bytes.Equal(decoded, first) || q.Get("issuer") != "BDSPro" || q.Get("algorithm") != "SHA1" || q.Get("digits") != "6" || q.Get("period") != "30" {
		t.Fatal("provisioning parameters invalid")
	}
	if _, err := totpProvisioningURI(first, "bad:label"); err == nil {
		t.Fatal("ambiguous account label accepted")
	}
	if _, err := totpProvisioningURI(nil, "person"); err == nil {
		t.Fatal("invalid secret accepted")
	}
}
