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
	generation := bytes.Repeat([]byte{0x11}, totpGenerationSize)
	sealed, err := sealTOTPSecret(key, keyID, userID, generation, secret)
	if err != nil || len(sealed) != 53 || bytes.Contains(sealed, secret) {
		t.Fatal("secret envelope creation failed")
	}
	second, err := sealTOTPSecret(key, keyID, userID, generation, secret)
	if err != nil || bytes.Equal(sealed[5:17], second[5:17]) {
		t.Fatal("random nonce not regenerated")
	}
	for _, data := range [][]byte{sealed, second} {
		opened, err := openTOTPSecret(key, keyID, userID, generation, data)
		if err != nil || !bytes.Equal(opened, secret) {
			t.Fatal("secret envelope round-trip failed")
		}
	}
	if _, err := openTOTPSecret(key, keyID, userID+1, generation, sealed); err == nil {
		t.Fatal("different user accepted")
	}
	if _, err := openTOTPSecret(key, keyID, userID, bytes.Repeat([]byte{0x12}, totpGenerationSize), sealed); err == nil {
		t.Fatal("different enrollment generation accepted")
	}
	if _, err := sealTOTPSecret(key, keyID, userID, nil, secret); err == nil {
		t.Fatal("missing generation accepted")
	}
	if _, err := openTOTPSecret(key, keyID+1, userID, generation, sealed); err == nil {
		t.Fatal("different key ID accepted")
	}
	if _, err := openTOTPSecret(bytes.Repeat([]byte{0x43}, 32), keyID, userID, generation, sealed); err == nil {
		t.Fatal("different key accepted")
	}
	for _, i := range []int{0, 4, 5, 17, len(sealed) - 1} {
		changed := bytes.Clone(sealed)
		changed[i] ^= 1
		if _, err := openTOTPSecret(key, keyID, userID, generation, changed); err == nil {
			t.Fatal("tampered envelope accepted")
		}
	}
	for i := 0; i < len(sealed); i++ {
		if _, err := openTOTPSecret(key, keyID, userID, generation, sealed[:i]); err == nil {
			t.Fatal("truncated envelope accepted")
		}
	}
	if _, err := sealTOTPSecret(nil, keyID, userID, generation, secret); err == nil {
		t.Fatal("missing encryption key accepted")
	}
	if _, err := sealTOTPSecret(key, 0, userID, generation, secret); err == nil {
		t.Fatal("missing key ID accepted")
	}
	if _, err := sealTOTPSecret(key, keyID, 0, generation, secret); err == nil {
		t.Fatal("invalid user ID accepted")
	}
	if _, err := sealTOTPSecret(key, keyID, userID, generation, nil); err == nil {
		t.Fatal("invalid secret accepted")
	}
}
