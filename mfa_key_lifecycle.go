package main

import (
	"context"
	"encoding/binary"
	"errors"
	"fmt"
	"log"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Operational boundary: never log user IDs, envelope bytes, keys or secrets.
func validateStoredMFAKeys(ctx context.Context, pool *pgxpool.Pool, key totpKeyConfig) error {
	tx, err := pool.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.RepeatableRead, AccessMode: pgx.ReadOnly})
	if err != nil {
		return fmt.Errorf("validate MFA keys: %w", databaseError(err))
	}
	defer rollbackTransaction(tx)
	q := db.New(tx)
	active, err := q.ListActiveMFAEnvelopes(ctx)
	if err != nil {
		return fmt.Errorf("validate active MFA keys: %w", databaseError(err))
	}
	pending, err := q.ListPendingMFAEnvelopes(ctx)
	if err != nil {
		return fmt.Errorf("validate pending MFA keys: %w", databaseError(err))
	}
	validate := func(userID int64, generation, envelope []byte) error {
		secret, err := key.open(userID, generation, envelope)
		if err != nil {
			return errors.New("stored MFA credential cannot be decrypted; restore configured encryption keys before startup")
		}
		clear(secret)
		return nil
	}
	for _, entry := range active {
		if err := validate(entry.UserID, entry.Generation, entry.SecretEnvelope); err != nil {
			return err
		}
	}
	for _, entry := range pending {
		if err := validate(entry.UserID, entry.Generation, entry.SecretEnvelope); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}

// Offline command. Stop every app instance first; back up DB and keyring.
// Re-encrypt in one transaction, retain generation and replay state.
func rotateMFAKeys(ctx context.Context, pool *pgxpool.Pool, key totpKeyConfig) error {
	if key.ID == 0 || len(key.Key) != 32 {
		return errors.New("rotation requires an active MFA key")
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return databaseError(err)
	}
	defer rollbackTransaction(tx)
	// Operational table lock, not a business query or user-provided SQL.
	if _, err := tx.Exec(ctx, "LOCK TABLE pending_totp_enrollments,user_totp_credentials IN ACCESS EXCLUSIVE MODE NOWAIT"); err != nil {
		return fmt.Errorf("stop all application instances before rotation: %w", databaseError(err))
	}
	q := db.New(tx)
	entries, err := q.ListActiveMFAEnvelopes(ctx)
	if err != nil {
		return databaseError(err)
	}
	rotated := 0
	for _, entry := range entries {
		secret, err := key.open(entry.UserID, entry.Generation, entry.SecretEnvelope)
		if err != nil {
			return errors.New("cannot decrypt existing MFA credential; rotation rolled back")
		}
		if binary.BigEndian.Uint32(entry.SecretEnvelope[1:5]) == key.ID {
			clear(secret)
			continue
		}
		envelope, err := sealTOTPSecret(key.Key, key.ID, entry.UserID, entry.Generation, secret)
		clear(secret)
		if err != nil {
			return errors.New("cannot encrypt MFA credential")
		}
		n, err := q.RotateMFAEnvelope(ctx, db.RotateMFAEnvelopeParams{
			SecretEnvelope: envelope, UserID: entry.UserID, Generation: entry.Generation,
		})
		if err != nil {
			return databaseError(err)
		}
		if n != 1 {
			return errors.New("MFA credential changed; rotation rolled back")
		}
		rotated++
	}
	if err := q.ClearPendingMFAEnrollments(ctx); err != nil {
		return databaseError(err)
	}
	if err := tx.Commit(ctx); err != nil {
		return databaseError(err)
	}
	log.Printf("MFA rotation committed: credentials_reencrypted=%d; pending enrollments cleared", rotated)
	return nil
}
