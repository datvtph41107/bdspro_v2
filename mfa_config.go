package main

import (
	"bytes"
	"encoding/hex"
	"errors"
	"strconv"
)

// A single configured key is sufficient for the pending-only stage.
// Do not rotate or discard a key that still protects retained credentials.
// Live key rotation and restore are required before active MFA is released.
type totpKeyConfig struct {
	ID  uint32
	Key []byte
}

func parseTOTPKey(rawKey, rawID string, registrationKey []byte) (totpKeyConfig, error) {
	if rawKey == "" && rawID == "" {
		return totpKeyConfig{}, nil
	}
	key, err := hex.DecodeString(rawKey)
	if err != nil || len(key) != 32 {
		return totpKeyConfig{}, errors.New("MFA_TOTP_KEY must contain 32 random bytes encoded as 64 hex characters")
	}
	id, err := strconv.ParseUint(rawID, 10, 32)
	if err != nil || id == 0 || strconv.FormatUint(id, 10) != rawID {
		return totpKeyConfig{}, errors.New("MFA_TOTP_KEY_ID must be a canonical positive uint32")
	}
	if bytes.Equal(key, registrationKey) || bytes.Equal(key, make([]byte, 32)) {
		return totpKeyConfig{}, errors.New("MFA_TOTP_KEY must be independent of the registration key and nonzero")
	}
	return totpKeyConfig{ID: uint32(id), Key: key}, nil
}
