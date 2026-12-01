package main

import (
	"bytes"
	"testing"
)

func TestTOTPSecretEnvelope(t *testing.T) {
	// Synthetic fixture key only; production keys must be independent random keys.
	key := bytes.Repeat([]byte{0x42}, 32)
	secret := []byte("12345678901234567890")
	const keyID = 7
	const userID = 42
	sealed, err := sealTOTPSecret(key, keyID, userID, secret)
	if err != nil || len(sealed) != 53 || bytes.Contains(sealed, secret) {
		t.Fatal("secret envelope creation failed")
	}
	second, err := sealTOTPSecret(key, keyID, userID, secret)
	if err != nil || bytes.Equal(sealed[5:17], second[5:17]) {
		t.Fatal("random nonce not regenerated")
	}
	for _, data := range [][]byte{sealed, second} {
		opened, err := openTOTPSecret(key, keyID, userID, data)
		if err != nil || !bytes.Equal(opened, secret) {
			t.Fatal("secret envelope round-trip failed")
		}
	}
	if _, err := openTOTPSecret(key, keyID, userID+1, sealed); err == nil {
		t.Fatal("different user accepted")
	}
	if _, err := openTOTPSecret(key, keyID+1, userID, sealed); err == nil {
		t.Fatal("different key ID accepted")
	}
	if _, err := openTOTPSecret(bytes.Repeat([]byte{0x43}, 32), keyID, userID, sealed); err == nil {
		t.Fatal("different key accepted")
	}
	for _, i := range []int{0, 4, 5, 17, len(sealed) - 1} {
		changed := bytes.Clone(sealed)
		changed[i] ^= 1
		if _, err := openTOTPSecret(key, keyID, userID, changed); err == nil {
			t.Fatal("tampered envelope accepted")
		}
	}
	for i := 0; i < len(sealed); i++ {
		if _, err := openTOTPSecret(key, keyID, userID, sealed[:i]); err == nil {
			t.Fatal("truncated envelope accepted")
		}
	}
	if _, err := sealTOTPSecret(nil, keyID, userID, secret); err == nil {
		t.Fatal("missing encryption key accepted")
	}
	if _, err := sealTOTPSecret(key, 0, userID, secret); err == nil {
		t.Fatal("missing key ID accepted")
	}
	if _, err := sealTOTPSecret(key, keyID, 0, secret); err == nil {
		t.Fatal("invalid user ID accepted")
	}
	if _, err := sealTOTPSecret(key, keyID, userID, nil); err == nil {
		t.Fatal("invalid secret accepted")
	}
}
