package main

import (
	"context"
	"net/http"
	"regexp"
	"strconv"
	"strings"
)

type mailLocaleKey struct{}

// RFC 9110 qvalue: 0–1 with at most three decimal digits.
var mailQuality = regexp.MustCompile(`^(0(\.[0-9]{0,3})?|1(\.0{0,3})?)$`)

// Accept-Language is an untrusted display preference, never an identity claim.
// Limit parsing to supported languages and a bounded header.
func resolveMailLocale(header string) string {
	if len(header) > 2048 { return "en" }
	selected := "en"
	best := -1.0
	for _, item := range strings.Split(header, ",") {
		parts := strings.Split(item, ";")
		tag := strings.ToLower(strings.TrimSpace(parts[0]))
		base := strings.SplitN(tag, "-", 2)[0]
		if base != "en" && base != "vi" { continue }
		q := 1.0
		if len(parts) > 2 { continue }
		if len(parts) == 2 {
			k, v, ok := strings.Cut(strings.TrimSpace(parts[1]), "=")
			if !ok || !strings.EqualFold(k, "q") || !mailQuality.MatchString(v) { continue }
			n, err := strconv.ParseFloat(v, 64)
			if err != nil { continue }
			q = n
		}
		if q>0 && q>best { selected,best=base,q }
	}
	return selected
}
func mailLocale(ctx context.Context) string {
	if ctx != nil { if value,ok:=ctx.Value(mailLocaleKey{}).(string);ok && value=="vi" { return "vi" } }
	return "en"
}
func withMailLocale(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter,r *http.Request){
		ctx:=context.WithValue(r.Context(),mailLocaleKey{},resolveMailLocale(strings.Join(r.Header.Values("Accept-Language"), ",")))
		next.ServeHTTP(w,r.WithContext(ctx))
	})
}
