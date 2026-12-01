package main

import "testing"

func TestUsernameRules(t *testing.T) {
	if normalizeUsername(" Gate_User ")!="gate_user" { t.Fatal("username normalization") }
	for _,name:=range []string{"abc","123","a_1","gate_user"} {
		if !validUsername(name) { t.Fatal("valid username rejected") }
	}
	for _,name:=range []string{"","ab","_abc","a.b","a-b","a@b","a b","ABC","Kabc","ábc","ａｂｃ","abcdefghijklmnopqrstuvwxyz1234567"} {
		if validUsername(normalizeUsername(name)) && name!="ABC" { t.Fatal("invalid username accepted") }
	}
}
