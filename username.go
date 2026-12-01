package main

import (
	"context"
	"strings"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5/pgtype"
)

func normalizeUsername(value string) string {
	// Only ASCII is accepted; do not fold Unicode lookalikes to ASCII.
	value = strings.TrimSpace(value)
	for i := range value {
		if value[i] >= 128 { return value }
	}
	return strings.ToLower(value)
}

func validUsername(value string) bool {
	if len(value)<3 || len(value)>32 { return false }
	for i:=range value {
		c:=value[i]
		if c>='a' && c<='z' || c>='0' && c<='9' || i>0 && c=='_' { continue }
		return false
	}
	return true
}

func usernameValue(value string) pgtype.Text {
	return pgtype.Text{String:value,Valid:value!=""}
}

// Email and username have disjoint namespaces: usernames never contain @.
func loginUser(ctx context.Context,q *db.Queries,identifier string) (db.User,error) {
	if strings.Contains(identifier,"@") { return q.GetUserByEmail(ctx,identifier) }
	return q.GetUserByUsername(ctx,usernameValue(identifier))
}

func matchesLoginIdentifier(user db.User,identifier string) bool {
	if strings.Contains(identifier,"@") { return user.Email==identifier }
	return user.Username.Valid && user.Username.String==identifier
}
