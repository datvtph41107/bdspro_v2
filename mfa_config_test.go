package main

import (
	"bytes"
	"encoding/hex"
	"strings"
	"testing"
)

func TestTOTPKeyConfiguration(t *testing.T) {
	registrationKey := bytes.Repeat([]byte{0x42}, 32)
	key := bytes.Repeat([]byte{0x43}, 32)
	raw := hex.EncodeToString(key)
	absent, err := parseTOTPKey("", "", registrationKey)
	if err != nil || absent.ID != 0 || absent.Key != nil {
		t.Fatal("optional key configuration rejected")
	}
	got, err := parseTOTPKey(raw, "7", registrationKey)
	if err != nil || got.ID != 7 || !bytes.Equal(got.Key, key) {
		t.Fatal("valid independent key rejected")
	}
	for _, tc := range []struct{ key, id string }{
		{raw, ""}, {"", "1"}, {raw, "0"}, {raw, "-1"},
		{raw, "4294967296"}, {raw, "01"}, {raw, "+1"},
		{"invalid", "1"}, {raw[:62], "1"},
		{strings.Repeat("00", 32), "1"},
		{hex.EncodeToString(registrationKey), "1"},
	} {
		bad, err := parseTOTPKey(tc.key, tc.id, registrationKey)
		if err == nil || bad.ID != 0 || bad.Key != nil {
			t.Fatal("invalid or shared key accepted")
		}
	}
}
