package main

import "testing"

func TestUsernameRules(t *testing.T) {
	if normalizeUsername(" Gate_User ")!="gate_user" { t.Fatal("username normalization") }
	for _,name:=range []string{"abc","123","a_1","gate_user"} {
		if !validUsername(name) { t.Fatal("valid username rejected") }
	}
	if normalizeUsername("ABC")!="abc" || !validUsername(normalizeUsername("ABC")) || validUsername("ABC") { t.Fatal("uppercase canonicalization boundary") }
	for _,name:=range []string{"","ab","_abc","a.b","a-b","a@b","a b","Kabc","ábc","ａｂｃ","abcdefghijklmnopqrstuvwxyz1234567"} {
		if validUsername(normalizeUsername(name)) { t.Fatal("invalid username accepted") }
	}
	if !validUsername("abcdefghijklmnopqrstuvwxyz123456") { t.Fatal("32-character username rejected") }
}
