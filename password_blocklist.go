package main

import (
	"bufio"
	"errors"
	"os"
	"strings"
)

// Small built-in baseline for obvious predictable secrets. Operators may
// load a vetted common/compromised-password corpus locally, without sending
// candidate passwords to an external service. This is not a breach database.
func loadPasswordBlocklist(path string) (map[string]struct{},error) {
	list:=map[string]struct{}{}
	for _,word:=range []string{
		"1234567","12345678","123456789","1234567890","7654321","qwertyu","qwertyui","qwerty123","abcdefg","abcdefgh",
		"password","password1","password123","letmein","iloveyou","admin123","welcome","welcome1","123123123",
		"passwordpassword","password12345678","123456789012345","1234567890123456",
		"123456789123456789","qwertyuiopasdfgh","qwertyuiopasdfghjkl",
		"abcdefghijklmnop","1234567890abcdef","iloveyouiloveyou",
		"adminadminadmin","administrator123","letmeinletmeinletmein",
		"bdsprobdsprobdspro","correcthorsebatterystaple",
	} {list[word]=struct{}{}}
	if path=="" {return list,nil}
	file,err:=os.Open(path)
	if err!=nil{return nil,errors.New("cannot open password blocklist")}
	defer file.Close()
	scanner:=bufio.NewScanner(file)
	scanner.Buffer(make([]byte,1024),4096)
	for scanner.Scan(){
		word:=strings.ToLower(scanner.Text())
		if len(word)>0&&len(word)<=256 {list[word]=struct{}{}}
		if len(list)>1000000{return nil,errors.New("password blocklist exceeds one million entries")}
	}
	if scanner.Err()!=nil{return nil,errors.New("cannot read password blocklist")}
	return list,nil
}

func (a *authService) passwordBlocked(password,email,username string) bool {
	value:=strings.ToLower(password)
	if _,ok:=a.passwordBlocklist[value];ok{return true}
	// Exact repeated patterns, not arbitrary substring/composition rules.
	runes:=[]rune(value)
	for width:=1;width<=4&&width<len(runes);width++{
		if len(runes)%width!=0{continue}
		repeated:=true
		for i:=width;i<len(runes);i++{if runes[i]!=runes[i%width]{repeated=false;break}}
		if repeated{return true}
	}
	local,_,_:=strings.Cut(strings.ToLower(email),"@")
	for _,identifier:=range []string{strings.ToLower(email),local,strings.ToLower(username),"bdspro"}{
		if identifier==""{continue}
		for _,suffix:=range []string{"","123","1234","12345","123456","12345678","123456789","1234567890","@123456789"}{
			if value==identifier+suffix{return true}
		}
	}
	return false
}
