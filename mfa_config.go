package main

import (
	"bytes"
	"encoding/binary"
	"encoding/hex"
	"errors"
	"strconv"
	"strings"
)

// The active key encrypts new credentials; previous keys decrypt retained
// envelopes. Do not discard a key that still protects credentials or backups.
type totpKeyConfig struct {
	ID  uint32
	Key []byte
	Previous map[uint32][]byte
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

// Previous keys are read-only. Use comma-separated id:hex entries and
// retain keys for the lifetime of every backup that contains their envelopes.
func (k *totpKeyConfig) loadPrevious(raw string, registrationKey []byte) error {
	if raw == "" { return nil }
	if k.ID == 0 { return errors.New("previous MFA keys require an active key") }
	previous := make(map[uint32][]byte)
	for _, entry := range strings.Split(raw,",") {
		id, hexKey, ok := strings.Cut(entry,":")
		if !ok { return errors.New("invalid MFA_TOTP_PREVIOUS_KEYS format") }
		p, err := parseTOTPKey(hexKey,id,registrationKey)
		if err != nil || p.ID == 0 || p.ID == k.ID || bytes.Equal(p.Key,k.Key) || previous[p.ID] != nil {
			return errors.New("invalid or duplicate previous MFA key")
		}
		for _, existing := range previous { if bytes.Equal(existing,p.Key) { return errors.New("duplicate MFA key material") } }
		previous[p.ID] = p.Key
	}
	k.Previous = previous
	return nil
}

func (k totpKeyConfig) open(userID int64, generation, envelope []byte) ([]byte,error) {
	if len(envelope) < totpSecretHeader || envelope[0] != totpSecretVersion { return nil,errors.New("invalid MFA envelope") }
	id := binary.BigEndian.Uint32(envelope[1:5])
	key := k.Previous[id]
	if id == k.ID { key = k.Key }
	return openTOTPSecret(key,id,userID,generation,envelope)
}
