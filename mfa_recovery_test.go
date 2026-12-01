package main

import (
	"crypto/sha256"
	"strings"
	"testing"
)

func TestRecoveryCodeGeneration(t *testing.T) {
	codes, err := newRecoveryCodes()
	if err != nil || len(codes) != recoveryCodeCount {
		t.Fatal("recovery code generation failed")
	}
	seen := make(map[[sha256.Size]byte]bool)
	for _, code := range codes {
		if len(code.Code) != 32 || seen[code.Hash] {
			t.Fatal("invalid or duplicate generated code")
		}
		seen[code.Hash] = true
		for _, input := range []string{code.Code, strings.ReplaceAll(code.Code, "-", "")} {
			got, ok := recoveryCodeHash(input)
			if !ok || got != code.Hash {
				t.Fatal("generated code round-trip failed")
			}
		}
	}
}

func TestRecoveryCodeCanonicalInput(t *testing.T) {
	// Public synthetic all-zero vector; never use as a credential.
	raw := strings.Repeat("A", 26)
	want := sha256.Sum256(make([]byte, 16))
	for _, input := range []string{raw, "AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AA"} {
		got, ok := recoveryCodeHash(input)
		if !ok || got != want {
			t.Fatal("canonical fixture rejected")
		}
	}
	for _, input := range []string{
		"", raw[:25], raw + "A", raw + "=", strings.ToLower(raw),
		raw[:25] + "B", raw[:25] + "0", raw[:25] + "\n",
		" AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AA",
		"AAA-AAAAA-AAAA-AAAA-AAAA-AAAA-AA",
		"AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-A-",
		"123456",
	} {
		if _, ok := recoveryCodeHash(input); ok {
			t.Fatal("noncanonical recovery code accepted")
		}
	}
}
