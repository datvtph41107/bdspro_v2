package main

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha1" // RFC 4226/6238 HMAC interoperability, not password hashing.
	"crypto/subtle"
	"encoding/base32"
	"encoding/binary"
	"errors"
	"fmt"
	"net/url"
	"strconv"
	"time"
)

const (
	totpSecretSize = 20
	totpPeriod     = int64(30)
	totpDigits     = 6
)

// newTOTPSecret returns a distinct 160-bit key per authenticator enrollment.
// The caller must protect it at rest and never log it.
func newTOTPSecret() ([]byte, error) {
	secret := make([]byte, totpSecretSize)
	if _, err := rand.Read(secret); err != nil {
		return nil, err
	}
	return secret, nil
}

// totpProvisioningURI is a credential, not public profile metadata.
// Return it only during an authorized enrollment over protected transport.
func totpProvisioningURI(secret []byte, account string) (string, error) {
	if len(secret) != totpSecretSize || account == "" {
		return "", errors.New("invalid TOTP enrollment parameters")
	}
	// A colon is reserved as the issuer/account delimiter in otpauth labels.
	// BDSPro's canonical email addresses and usernames are the intended labels.
	for _, ch := range account {
		if ch == ':' || ch < 32 || ch == 127 {
			return "", errors.New("invalid TOTP account label")
		}
	}
	const issuer = "BDSPro"
	q := url.Values{
		"secret":    {base32.StdEncoding.WithPadding(base32.NoPadding).EncodeToString(secret)},
		"issuer":    {issuer},
		"algorithm": {"SHA1"},
		"digits":    {strconv.Itoa(totpDigits)},
		"period":    {strconv.FormatInt(totpPeriod, 10)},
	}
	u := url.URL{Scheme: "otpauth", Host: "totp", Path: "/" + issuer + ":" + account, RawQuery: q.Encode()}
	return u.String(), nil
}

// totpCode implements HOTP dynamic truncation over a time-step counter.
// It is private; callers must validate secret length and nonnegative counter.
func totpCode(secret []byte, counter int64) string {
	var message [8]byte
	binary.BigEndian.PutUint64(message[:], uint64(counter))
	mac := hmac.New(sha1.New, secret)
	_, _ = mac.Write(message[:])
	sum := mac.Sum(nil)
	offset := int(sum[len(sum)-1] & 0x0f)
	value := binary.BigEndian.Uint32(sum[offset:offset+4]) & 0x7fffffff
	return fmt.Sprintf("%06d", value%1000000)
}

// matchTOTP checks exactly the current step and one adjacent step each way.
// Return the greatest matching counter (rare collisions are resolved upward).
// Matching is NOT consumption. A transaction must advance the persisted
// last accepted counter and complete the protected action atomically.
func matchTOTP(secret []byte, code string, now time.Time) (int64, bool) {
	if len(secret) != totpSecretSize || len(code) != totpDigits || now.Unix() < 0 {
		return 0, false
	}
	for i := 0; i < len(code); i++ {
		if code[i] < '0' || code[i] > '9' {
			return 0, false
		}
	}
	step := now.Unix() / totpPeriod
	matched := int64(-1)
	for delta := int64(-1); delta <= 1; delta++ {
		candidate := step + delta
		if candidate < 0 {
			continue
		}
		if subtle.ConstantTimeCompare([]byte(totpCode(secret, candidate)), []byte(code)) == 1 {
			matched = candidate
		}
	}
	if matched < 0 {
		return 0, false
	}
	return matched, true
}
