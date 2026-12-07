package main

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"fmt"
	"strings"
	"unicode/utf8"

	"golang.org/x/crypto/argon2"
)

// New credentials only. Existing password verification must not impose this minimum.
const minPasswordCharacters = 15
const maxPasswordBytes = 256

// Existing credentials must remain usable after creation requirements change.
// Validate their input envelope without applying new-password restrictions.
func validCurrentPassword(password string) bool {
	return password != "" && len(password) <= maxPasswordBytes && utf8.ValidString(password)
}

func validPassword(password string) bool {
	return validCurrentPassword(password) && utf8.RuneCountInString(password) >= minPasswordCharacters
}

const (
	passwordHashMemory      uint32 = 19 * 1024
	passwordHashIterations  uint32 = 2
	passwordHashParallelism uint8  = 1
	passwordHashSaltLength         = 16
	passwordHashKeyLength   uint32 = 32
)

var passwordHashPrefix = fmt.Sprintf("$argon2id$v=%d$m=%d,t=%d,p=%d$",
	argon2.Version, passwordHashMemory, passwordHashIterations, passwordHashParallelism)

func hashPassword(password string) (string, error) {
	salt := make([]byte, passwordHashSaltLength)

	if _, err := rand.Read(salt); err != nil {
		return "", err
	}

	hash := argon2.IDKey(
		[]byte(password),
		salt,
		passwordHashIterations,
		passwordHashMemory,
		passwordHashParallelism,
		passwordHashKeyLength,
	)

	return passwordHashPrefix + base64.RawStdEncoding.EncodeToString(salt) +
		"$" + base64.RawStdEncoding.EncodeToString(hash), nil
}

func verifyPassword(password, encodedHash string) bool {
	if !validCurrentPassword(password) {
		return false
	}
	// Only the supported profile may allocate Argon2 memory. Never accept
	// arbitrary work factors from a stored hash.
	payload, ok := strings.CutPrefix(encodedHash, passwordHashPrefix)
	if !ok {
		return false
	}
	parts := strings.Split(payload, "$")
	if len(parts) != 2 {
		return false
	}

	salt, err := base64.RawStdEncoding.DecodeString(parts[0])
	if err != nil || len(salt) != passwordHashSaltLength {
		return false
	}

	hash, err := base64.RawStdEncoding.DecodeString(parts[1])
	if err != nil || len(hash) != int(passwordHashKeyLength) {
		return false
	}

	computed := argon2.IDKey(
		[]byte(password),
		salt,
		passwordHashIterations,
		passwordHashMemory,
		passwordHashParallelism,
		passwordHashKeyLength,
	)

	return subtle.ConstantTimeCompare(hash, computed) == 1
}
