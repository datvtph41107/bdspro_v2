package main

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/binary"
	"errors"
)

// Envelope v1: version (1) || key ID (4) || nonce (12) || ciphertext (20+16).
// The key must be a dedicated randomly generated 256-bit MFA encryption key.
// Key selection, loading, retention and rotation belong to the future key
// lifecycle, not this cryptographic primitive. No v1 envelopes were persisted before
// generation binding was added.
const (
	totpSecretVersion = byte(1)
	totpSecretHeader  = 5
	totpGenerationSize = 16
)

// Bind ciphertext to canonical user identity, enrollment generation and key version.
// AEAD authenticates the metadata without storing another copy of userID.
func totpSecretCipher(key []byte, keyID uint32, userID int64, generation []byte) (cipher.AEAD, []byte, error) {
	if len(key) != 32 || keyID == 0 || userID <= 0 || len(generation) != totpGenerationSize {
		return nil, nil, errors.New("invalid MFA key context")
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, nil, err
	}
	aead, err := cipher.NewGCM(block)
	if err != nil {
		return nil, nil, err
	}
	aad := make([]byte, 13+totpGenerationSize)
	aad[0] = totpSecretVersion
	binary.BigEndian.PutUint32(aad[1:5], keyID)
	binary.BigEndian.PutUint64(aad[5:13], uint64(userID))
	copy(aad[13:], generation)
	return aead, aad, nil
}

func sealTOTPSecret(key []byte, keyID uint32, userID int64, generation, secret []byte) ([]byte, error) {
	if len(secret) != totpSecretSize {
		return nil, errors.New("invalid TOTP secret length")
	}
	aead, aad, err := totpSecretCipher(key, keyID, userID, generation)
	if err != nil {
		return nil, err
	}
	sealed := make([]byte, totpSecretHeader+aead.NonceSize())
	copy(sealed, aad[:totpSecretHeader])
	nonce := sealed[totpSecretHeader:]
	if _, err := rand.Read(nonce); err != nil {
		return nil, err
	}
	// Append to the prefix (header and nonce). The AEAD covers aad, including
	// the immutable account ID and generation. Limit encryptions per key to below 2^32.
	return aead.Seal(sealed, nonce, secret, aad), nil
}

func openTOTPSecret(key []byte, keyID uint32, userID int64, generation, sealed []byte) ([]byte, error) {
	aead, aad, err := totpSecretCipher(key, keyID, userID, generation)
	if err != nil {
		return nil, err
	}
	prefixSize := totpSecretHeader + aead.NonceSize()
	if len(sealed) != prefixSize+totpSecretSize+aead.Overhead() ||
		sealed[0] != totpSecretVersion || binary.BigEndian.Uint32(sealed[1:5]) != keyID {
		return nil, errors.New("invalid MFA secret envelope")
	}
	secret, err := aead.Open(nil, sealed[totpSecretHeader:prefixSize], sealed[prefixSize:], aad)
	if err != nil {
		return nil, errors.New("MFA secret authentication failed")
	}
	return secret, nil
}
