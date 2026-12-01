package main

import (
	"bytes"
	"context"
	"testing"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Called only by the guarded disposable integration test. All active
// credentials are synthetic fixtures; no production activation path exists.
func testActiveTOTPReplay(t *testing.T, ctx context.Context, pool *pgxpool.Pool) {
	t.Helper()
	var uid int64
	if err := pool.QueryRow(ctx, "INSERT INTO users(display_name,email,password_hash,email_verified_at) VALUES ('Replay lab','mfa-replay@example.invalid','synthetic-fixture',statement_timestamp()) RETURNING id").Scan(&uid); err != nil {
		t.Fatal("create replay fixture user")
	}
	defer func() {
		if _, err := pool.Exec(ctx, "DELETE FROM user_totp_credentials WHERE user_id=$1", uid); err != nil {
			t.Error("remove replay fixture credential")
		}
		if _, err := pool.Exec(ctx, "DELETE FROM users WHERE id=$1", uid); err != nil {
			t.Error("remove replay fixture user")
		}
	}()
	key := bytes.Repeat([]byte{0x43}, 32)
	gen := bytes.Repeat([]byte{0x51}, totpGenerationSize)
	seed := []byte("12345678901234567890")
	envelope, err := sealTOTPSecret(key, 7, uid, gen, seed)
	if err != nil {
		t.Fatal("seal replay fixture")
	}
	// Enrollment counter 100 has already been consumed in the fixture.
	if _, err := pool.Exec(ctx, "INSERT INTO user_totp_credentials(user_id,generation,secret_envelope,last_used_step) VALUES ($1,$2,$3,100)", uid, gen, envelope); err != nil {
		t.Fatal("insert active credential fixture")
	}
	q := db.New(pool)
	expect := func(step int64, generation []byte, expected int64) {
		t.Helper()
		n, err := q.ConsumeTOTPStep(ctx, db.ConsumeTOTPStepParams{UserID: uid, Generation: generation, Step: step})
		if err != nil || n != expected {
			t.Fatal("unexpected counter consumption")
		}
	}
	expect(100, gen, 0)
	expect(99, gen, 0)
	expect(101, bytes.Repeat([]byte{0x52}, totpGenerationSize), 0)

	// Two separate transactions race for the same already-verified counter.
	type outcome struct {
		count int64
		err error
	}
	results := make(chan outcome, 2)
	start := make(chan struct{})
	for i := 0; i < 2; i++ {
		go func() {
			<-start
			tx, err := pool.Begin(ctx)
			if err != nil {
				results <- outcome{err: err}
				return
			}
			defer tx.Rollback(ctx)
			n, err := db.New(tx).ConsumeTOTPStep(ctx, db.ConsumeTOTPStepParams{UserID: uid, Generation: gen, Step: 101})
			if err == nil {
				err = tx.Commit(ctx)
			}
			results <- outcome{count: n, err: err}
		}()
	}
	close(start)
	a, b := <-results, <-results
	if a.err != nil || b.err != nil || a.count+b.count != 1 {
		t.Fatal("concurrent replay must have exactly one committed consumer")
	}
	expect(101, gen, 0)

	// A protected action failing in the same transaction must not burn a code.
	tx, err := pool.Begin(ctx)
	if err != nil {
		t.Fatal("begin rollback fixture")
	}
	defer tx.Rollback(ctx)
	n, err := db.New(tx).ConsumeTOTPStep(ctx, db.ConsumeTOTPStepParams{UserID: uid, Generation: gen, Step: 102})
	if err != nil || n != 1 {
		t.Fatal("transactional consume failed")
	}
	// Deliberately fail a subsequent SQL statement, then roll back.
	if _, err = tx.Exec(ctx, "SELECT 1/0"); err == nil {
		t.Fatal("expected protected-action failure")
	}
	if err := tx.Rollback(ctx); err != nil {
		t.Fatal("rollback failed")
	}
	expect(102, gen, 1)
	row, err := q.GetUserTOTPCredential(ctx, uid)
	if err != nil || row.LastUsedStep != 102 || !bytes.Equal(row.Generation, gen) || !bytes.Equal(row.SecretEnvelope, envelope) {
		t.Fatal("credential metadata or committed counter incorrect")
	}
	t.Log("PASS: active TOTP monotonic counter, stale generation, two committed contenders and protected-action rollback")
}
