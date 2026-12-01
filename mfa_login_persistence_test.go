package main

import (
	"bytes"
	"context"
	"errors"
	"testing"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Called only after the existing disposable database guards. This exercises
// persistence, not an HTTP login or authorization to issue a session.
func testMFALoginPersistence(t *testing.T, ctx context.Context, pool *pgxpool.Pool) {
	t.Helper()
	var uid int64
	if err := pool.QueryRow(ctx, "INSERT INTO users(display_name,email,password_hash,email_verified_at) VALUES ('MFA login lab','mfa-login@example.invalid','synthetic-fixture',statement_timestamp()) RETURNING id").Scan(&uid); err != nil {
		t.Fatal("create login proof fixture")
	}
	t.Cleanup(func() {
		if _, err := pool.Exec(ctx, "DELETE FROM user_totp_credentials WHERE user_id=$1", uid); err != nil {
			t.Error("remove fixture credential")
		}
		if _, err := pool.Exec(ctx, "DELETE FROM users WHERE id=$1", uid); err != nil {
			t.Error("remove fixture user")
		}
	})
	gen := bytes.Repeat([]byte{0x71}, totpGenerationSize)
	env, err := sealTOTPSecret(bytes.Repeat([]byte{0x43}, 32), 7, uid, gen, []byte("12345678901234567890"))
	if err != nil {
		t.Fatal("seal login fixture")
	}
	if _, err := pool.Exec(ctx, "INSERT INTO user_totp_credentials(user_id,generation,secret_envelope,last_used_step) VALUES ($1,$2,$3,100)", uid, gen, env); err != nil {
		t.Fatal("insert fixture credential")
	}
	q := db.New(pool)
	h := func(tag byte) []byte { return bytes.Repeat([]byte{tag}, 32) }
	browser := h(0x72)
	put := func(token []byte, method, subject, transport string, remembered bool) {
		t.Helper()
		n, err := q.PutMFALoginProof(ctx, db.PutMFALoginProofParams{
			UserID: uid, Generation: gen, TokenHash: token, BrowserHash: browser,
			PrimaryMethod: method, GoogleSubject: subject, StaySignedIn: remembered, Transport: transport,
		})
		if err != nil || n != 1 {
			t.Fatal("put bound login proof failed")
		}
	}
	missing := func(token, browserHash []byte, transport string) {
		t.Helper()
		_, err := q.GetMFALoginProof(ctx, db.GetMFALoginProofParams{TokenHash: token, BrowserHash: browserHash, Transport: transport})
		if !errors.Is(err, pgx.ErrNoRows) {
			t.Fatal("invalid login proof accepted")
		}
	}
	get := func(token []byte, method, subject, transport string, remembered bool) {
		t.Helper()
		row, err := q.GetMFALoginProof(ctx, db.GetMFALoginProofParams{TokenHash: token, BrowserHash: browser, Transport: transport})
		if err != nil || row.UserID != uid || !bytes.Equal(row.Generation, gen) ||
			row.PrimaryMethod != method || row.GoogleSubject != subject || row.StaySignedIn != remembered {
			t.Fatal("stored login proof policy mismatch")
		}
	}
	t1, t2, t3 := h(0x73), h(0x74), h(0x75)
	put(t1, "password", "", "cookie", true)
	get(t1, "password", "", "cookie", true)
	missing(t1, h(0x76), "cookie")
	missing(t1, browser, "bearer")
	reserve := func(generation []byte, want int64) {
		t.Helper()
		n, err := q.ReserveMFAVerificationAttempt(ctx, db.ReserveMFAVerificationAttemptParams{UserID: uid, Generation: generation})
		if err != nil || n != want {
			t.Fatal("unexpected verification budget reservation")
		}
	}
	reserve(gen, 1)
	put(t2, "google_association", "synthetic-google-subject", "bearer", false)
	missing(t1, browser, "cookie")
	get(t2, "google_association", "synthetic-google-subject", "bearer", false)
	reserve(h(0x77)[:totpGenerationSize], 0)

	// The budget is shared across proof replacement and factor types. Eight
	// independent contenders compete for the four remaining reservations.
	type result struct { n int64; err error }
	start := make(chan struct{})
	results := make(chan result, 8)
	for i := 0; i < 8; i++ {
		go func() {
			<-start
			n, err := db.New(pool).ReserveMFAVerificationAttempt(ctx, db.ReserveMFAVerificationAttemptParams{UserID: uid, Generation: gen})
			results <- result{n, err}
		}()
	}
	close(start)
	var accepted int64
	for i := 0; i < 8; i++ {
		r := <-results
		if r.err != nil || r.n < 0 || r.n > 1 {
			t.Fatal("invalid budget contender outcome")
		}
		accepted += r.n
	}
	if accepted != 4 {
		t.Fatal("shared budget exceeded or lost reservations")
	}
	put(t3, "google", "synthetic-google-subject", "cookie", true)
	reserve(gen, 0)
	if _, err := pool.Exec(ctx, "UPDATE mfa_verification_budgets SET window_ends_at=statement_timestamp()-interval '1 second' WHERE user_id=$1", uid); err != nil {
		t.Fatal("fixture budget expiry")
	}
	reserve(gen, 1)

	consume := func(q *db.Queries, token []byte, want int64) {
		t.Helper()
		n, err := q.ConsumeMFALoginProof(ctx, db.ConsumeMFALoginProofParams{UserID: uid, Generation: gen, TokenHash: token, BrowserHash: browser, Transport: "cookie"})
		if err != nil || n != want {
			t.Fatal("unexpected login proof consumption")
		}
	}
	consume(q, t2, 0)
	tx, err := pool.Begin(ctx)
	if err != nil {
		t.Fatal("begin protected action")
	}
	defer tx.Rollback(ctx)
	consume(db.New(tx), t3, 1)
	if _, err := tx.Exec(ctx, "SELECT 1/0"); err == nil {
		t.Fatal("expected protected action failure")
	}
	if err := tx.Rollback(ctx); err != nil {
		t.Fatal("rollback protected action")
	}
	get(t3, "google", "synthetic-google-subject", "cookie", true)
	// The independent reservation remains committed despite action rollback.
	var attempts int
	if err := pool.QueryRow(ctx, "SELECT attempts FROM mfa_verification_budgets WHERE user_id=$1", uid).Scan(&attempts); err != nil || attempts != 1 {
		t.Fatal("protected rollback incorrectly changed budget")
	}
	consume(q, t3, 1)
	consume(q, t3, 0)
	put(t1, "password", "", "cookie", false)
	if _, err := pool.Exec(ctx, "UPDATE mfa_login_proofs SET created_at=statement_timestamp()-interval '6 minutes',expires_at=statement_timestamp()-interval '1 minute' WHERE token_hash=$1", t1); err != nil {
		t.Fatal("fixture proof expiry")
	}
	missing(t1, browser, "cookie")
	consume(q, t1, 0)
	n, err := q.DeleteExpiredMFALoginProofs(ctx)
	if err != nil || n != 1 {
		t.Fatal("expired proof cleanup failed")
	}
	put(t2, "password", "", "cookie", false)
	n, err = q.DeleteUserMFALoginProofs(ctx, uid)
	if err != nil || n != 1 {
		t.Fatal("user proof invalidation failed")
	}
	missing(t2, browser, "cookie")
	t.Log("PASS: MFA proof binding, supersession, expiry, rollback and shared concurrent account budget")
}
