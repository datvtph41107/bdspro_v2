package main

import (
	"bytes"
	"context"
	"errors"
	"testing"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Called only after the existing disposable database marker and empty-schema guards.
func testPendingTOTPEnrollment(t *testing.T, ctx context.Context, pool *pgxpool.Pool) {
	t.Helper()
	tx, err := pool.Begin(ctx)
	if err != nil {
		t.Fatal("begin pending enrollment fixture")
	}
	defer tx.Rollback(ctx)
	q := db.New(tx)
	var uid, sid, other, passwordless int64
	createSession := func(email string, password any, tag byte) (int64, int64) {
		t.Helper()
		var userID, sessionID int64
		if err := tx.QueryRow(ctx, "INSERT INTO users(display_name,email,password_hash,email_verified_at) VALUES ('MFA fixture',$1,$2,statement_timestamp()) RETURNING id", email, password).Scan(&userID); err != nil {
			t.Fatal("create MFA fixture user")
		}
		s, err := q.CreateSession(ctx, db.CreateSessionParams{UserID: userID, TokenHash: bytes.Repeat([]byte{tag}, 32), SessionMode: "short", AuthMethod: "password", UserAgent: "fixture"})
		if err != nil {
			t.Fatal("create MFA fixture session")
		}
		sessionID = s.ID
		return userID, sessionID
	}
	uid, sid = createSession("mfa-a@example.invalid", "synthetic-fixture", 0xa1)
	_, other = createSession("mfa-b@example.invalid", "synthetic-fixture", 0xa2)
	_, passwordless = createSession("mfa-c@example.invalid", nil, 0xa3)
	key := bytes.Repeat([]byte{0x43}, 32)
	secret := []byte("12345678901234567890")
	g1 := bytes.Repeat([]byte{1}, totpGenerationSize)
	g2 := bytes.Repeat([]byte{2}, totpGenerationSize)
	put := func(id int64, gen []byte, expected int64) {
		t.Helper()
		env, err := sealTOTPSecret(key, 7, uid, gen, secret)
		if err != nil {
			t.Fatal("seal fixture")
		}
		n, err := q.PutPendingTOTPEnrollment(ctx, db.PutPendingTOTPEnrollmentParams{SessionID: id, Generation: gen, SecretEnvelope: env})
		if err != nil || n != expected {
			t.Fatal("unexpected pending enrollment write")
		}
	}
	get := func(id int64, gen []byte, allowed bool) {
		t.Helper()
		row, err := q.GetPendingTOTPEnrollment(ctx, db.GetPendingTOTPEnrollmentParams{SessionID: id, Generation: gen})
		if !allowed {
			if !errors.Is(err, pgx.ErrNoRows) {
				t.Fatal("invalid pending enrollment lookup accepted")
			}
			return
		}
		if err != nil {
			t.Fatal("valid pending enrollment lookup failed")
		}
		opened, err := openTOTPSecret(key, 7, uid, gen, row.SecretEnvelope)
		if err != nil || !bytes.Equal(opened, secret) {
			t.Fatal("pending enrollment envelope mismatch")
		}
		if !row.ExpiresAt.Time.After(row.CreatedAt.Time) || row.ExpiresAt.Time.Sub(row.CreatedAt.Time) > 5*time.Minute {
			t.Fatal("pending deadline not bounded")
		}
	}
	put(passwordless, g1, 0)
	// Cap pending setup to a shorter existing session idle deadline.
	if _, err := tx.Exec(ctx, "UPDATE sessions SET idle_expires_at=statement_timestamp()+interval '2 minutes' WHERE id=$1", sid); err != nil {
		t.Fatal("fixture idle deadline")
	}
	put(sid, g1, 1)
	var bounded bool
	if err := tx.QueryRow(ctx, "SELECT p.expires_at=s.idle_expires_at FROM pending_totp_enrollments p JOIN sessions s ON s.id=p.session_id WHERE p.session_id=$1", sid).Scan(&bounded); err != nil || !bounded {
		t.Fatal("session deadline not preserved")
	}
	get(sid, g1, true)
	get(other, g1, false)
	put(sid, g2, 1)
	get(sid, g1, false)
	get(sid, g2, true)
	n, err := q.DeletePendingTOTPEnrollment(ctx, db.DeletePendingTOTPEnrollmentParams{SessionID: sid, Generation: g1})
	if err != nil || n != 0 {
		t.Fatal("stale generation canceled current enrollment")
	}
	n, err = q.DeletePendingTOTPEnrollment(ctx, db.DeletePendingTOTPEnrollmentParams{SessionID: other, Generation: g2})
	if err != nil || n != 0 {
		t.Fatal("other session canceled enrollment")
	}
	if _, err := tx.Exec(ctx, "UPDATE pending_totp_enrollments SET created_at=statement_timestamp()-interval '6 minutes', expires_at=statement_timestamp()-interval '1 minute' WHERE session_id=$1", sid); err != nil {
		t.Fatal("fixture expiry")
	}
	get(sid, g2, false)
	put(sid, g1, 1)
	if _, err := tx.Exec(ctx, "UPDATE sessions SET revoked_at=statement_timestamp(),revoke_reason='logout' WHERE id=$1", sid); err != nil {
		t.Fatal("fixture revoke")
	}
	get(sid, g1, false)
	put(sid, g2, 0)
	// No active MFA store, route or session change is introduced by setup.
	t.Log("PASS: pending enrollment session ownership, expiry cap, generation rotation, stale cancellation and revoked session rejection")
}
