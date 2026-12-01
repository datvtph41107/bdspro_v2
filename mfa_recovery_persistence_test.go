package main

import (
	"bytes"
	"context"
	"testing"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Invoked only by the existing guarded disposable DB integration gate.
func testTOTPRecoveryPersistence(t *testing.T, ctx context.Context, pool *pgxpool.Pool) {
	t.Helper()
	create := func(email string, tag byte) (int64, []byte) {
		t.Helper()
		var uid int64
		if err := pool.QueryRow(ctx, "INSERT INTO users(display_name,email,password_hash,email_verified_at) VALUES ('Recovery lab',$1,'synthetic-fixture',statement_timestamp()) RETURNING id", email).Scan(&uid); err != nil {
			t.Fatal("create recovery fixture user")
		}
		t.Cleanup(func() {
			if _, err := pool.Exec(ctx, "DELETE FROM user_totp_credentials WHERE user_id=$1", uid); err != nil {
				t.Error("remove recovery fixture credential")
			}
			if _, err := pool.Exec(ctx, "DELETE FROM users WHERE id=$1", uid); err != nil {
				t.Error("remove recovery fixture user")
			}
		})
		gen := bytes.Repeat([]byte{tag}, totpGenerationSize)
		env, err := sealTOTPSecret(bytes.Repeat([]byte{0x43}, 32), 7, uid, gen, []byte("12345678901234567890"))
		if err != nil {
			t.Fatal("seal recovery fixture")
		}
		if _, err := pool.Exec(ctx, "INSERT INTO user_totp_credentials(user_id,generation,secret_envelope,last_used_step) VALUES ($1,$2,$3,100)", uid, gen, env); err != nil {
			t.Fatal("insert recovery fixture credential")
		}
		return uid, gen
	}
	uid, gen := create("recovery-a@example.invalid", 0x61)
	other, otherGen := create("recovery-b@example.invalid", 0x62)
	q := db.New(pool)
	codes, err := newRecoveryCodes()
	if err != nil {
		t.Fatal("generate fixture codes")
	}
	insert := func(q *db.Queries, id int64, generation []byte, code recoveryCode, want int64) {
		t.Helper()
		n, err := q.CreateTOTPRecoveryCode(ctx, db.CreateTOTPRecoveryCodeParams{UserID: id, Generation: generation, CodeHash: code.Hash[:]})
		if err != nil || n != want {
			t.Fatal("unexpected recovery code insertion")
		}
	}
	consume := func(q *db.Queries, id int64, generation []byte, code recoveryCode, want int64) {
		t.Helper()
		n, err := q.ConsumeTOTPRecoveryCode(ctx, db.ConsumeTOTPRecoveryCodeParams{UserID: id, Generation: generation, CodeHash: code.Hash[:]})
		if err != nil || n != want {
			t.Fatal("unexpected recovery code consumption")
		}
	}
	count := func(q *db.Queries, id int64, generation []byte, want int64) {
		t.Helper()
		n, err := q.CountTOTPRecoveryCodes(ctx, db.CountTOTPRecoveryCodesParams{UserID: id, Generation: generation})
		if err != nil || n != want {
			t.Fatal("unexpected remaining recovery code count")
		}
	}
	insert(q, other, gen, codes[0], 0)
	for _, code := range codes {
		insert(q, uid, gen, code, 1)
	}
	insert(q, other, otherGen, codes[0], 1)
	count(q, uid, gen, 10)
	consume(q, other, gen, codes[0], 0)
	consume(q, uid, otherGen, codes[0], 0)
	consume(q, uid, gen, codes[0], 1)
	consume(q, uid, gen, codes[0], 0)
	count(q, other, otherGen, 1)

	type result struct {
		n int64
		err error
	}
	start := make(chan struct{})
	results := make(chan result, 2)
	for i := 0; i < 2; i++ {
		go func() {
			<-start
			tx, err := pool.Begin(ctx)
			if err != nil {
				results <- result{err: err}
				return
			}
			defer tx.Rollback(ctx)
			n, err := db.New(tx).ConsumeTOTPRecoveryCode(ctx, db.ConsumeTOTPRecoveryCodeParams{UserID: uid, Generation: gen, CodeHash: codes[1].Hash[:]})
			if err == nil {
				err = tx.Commit(ctx)
			}
			results <- result{n: n, err: err}
		}()
	}
	close(start)
	a, b := <-results, <-results
	if a.err != nil || b.err != nil || a.n+b.n != 1 {
		t.Fatal("recovery replay must have exactly one committed consumer")
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		t.Fatal("begin protected-action rollback")
	}
	defer tx.Rollback(ctx)
	consume(db.New(tx), uid, gen, codes[2], 1)
	if _, err = tx.Exec(ctx, "SELECT 1/0"); err == nil {
		t.Fatal("expected protected action failure")
	}
	if err := tx.Rollback(ctx); err != nil {
		t.Fatal("rollback failed")
	}
	consume(q, uid, gen, codes[2], 1)
	count(q, uid, gen, 7)

	// Replacement is all-or-nothing. No public regeneration handler yet.
	next, err := newRecoveryCodes()
	if err != nil {
		t.Fatal("generate replacement fixture")
	}
	replace := func(commit bool) {
		t.Helper()
		tx, err := pool.Begin(ctx)
		if err != nil {
			t.Fatal("begin replacement")
		}
		defer tx.Rollback(ctx)
		qt := db.New(tx)
		n, err := qt.DeleteTOTPRecoveryCodes(ctx, db.DeleteTOTPRecoveryCodesParams{UserID: uid, Generation: gen})
		if err != nil || n != 7 {
			t.Fatal("delete old recovery set")
		}
		for _, code := range next {
			insert(qt, uid, gen, code, 1)
		}
		count(qt, uid, gen, 10)
		if commit {
			err = tx.Commit(ctx)
		} else {
			err = tx.Rollback(ctx)
		}
		if err != nil {
			t.Fatal("finish replacement transaction")
		}
	}
	replace(false)
	count(q, uid, gen, 7)
	consume(q, uid, gen, next[0], 0)
	replace(true)
	count(q, uid, gen, 10)
	for _, old := range codes {
		consume(q, uid, gen, old, 0)
	}
	consume(q, uid, gen, next[0], 1)
	count(q, uid, gen, 9)
	count(q, other, otherGen, 1)
	t.Log("PASS: recovery code ownership, replay race, rollback, atomic replacement and old-set rejection")
}
