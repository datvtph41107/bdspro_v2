package main

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base32"
	"errors"
	"strings"
)

const (
	recoveryCodeCount = 10
	recoveryCodeBytes = 16
	recoveryCodeChars = 26
)

// Keep raw codes in memory only until the successful activation or regeneration
// response. Persist only Hash; never serialize this internal type wholesale.
type recoveryCode struct {
	Code string
	Hash [sha256.Size]byte
}

func newRecoveryCodes() ([]recoveryCode, error) {
	encoding := base32.StdEncoding.WithPadding(base32.NoPadding)
	codes := make([]recoveryCode, 0, recoveryCodeCount)
	seen := make(map[[sha256.Size]byte]struct{}, recoveryCodeCount)
	for len(codes) < recoveryCodeCount {
		var secret [recoveryCodeBytes]byte
		if _, err := rand.Read(secret[:]); err != nil {
			return nil, errors.New("generate recovery code")
		}
		hash := sha256.Sum256(secret[:])
		if _, exists := seen[hash]; exists {
			continue
		}
		seen[hash] = struct{}{}
		raw := encoding.EncodeToString(secret[:])
		codes = append(codes, recoveryCode{
			Code: raw[:4] + "-" + raw[4:8] + "-" + raw[8:12] + "-" +
				raw[12:16] + "-" + raw[16:20] + "-" + raw[20:24] + "-" + raw[24:],
			Hash: hash,
		})
	}
	return codes, nil
}

// Accept uppercase Base32 only, with either exact displayed grouping or
// no separators. Reject noncanonical trailing bits and all other characters.
// The 128-bit random input makes a SHA-256 digest appropriate; do not reuse
// this function for six-digit OTPs or user-selected passwords.
func recoveryCodeHash(code string) ([sha256.Size]byte, bool) {
	var zero [sha256.Size]byte
	if len(code) == recoveryCodeChars+6 {
		for _, i := range []int{4, 9, 14, 19, 24, 29} {
			if code[i] != '-' {
				return zero, false
			}
		}
		code = strings.ReplaceAll(code, "-", "")
	}
	if len(code) != recoveryCodeChars {
		return zero, false
	}
	encoding := base32.StdEncoding.WithPadding(base32.NoPadding)
	raw, err := encoding.DecodeString(code)
	if err != nil || len(raw) != recoveryCodeBytes || encoding.EncodeToString(raw) != code {
		return zero, false
	}
	return sha256.Sum256(raw), true
}
