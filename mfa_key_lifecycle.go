package main

import (
	"context"
	"encoding/binary"
	"errors"
	"fmt"
	"log"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Operational queries intentionally belong to this offline maintenance
// boundary, not the HTTP path. Never print envelope, key, secret or user ID.
type storedMFAEnvelope struct {
	userID int64
	generation, envelope []byte
}

func readMFAEnvelopes(ctx context.Context, tx pgx.Tx, query string) ([]storedMFAEnvelope,error) {
	rows,err:=tx.Query(ctx,query)
	if err!=nil { return nil,err }
	defer rows.Close()
	var result []storedMFAEnvelope
	for rows.Next() {
		var entry storedMFAEnvelope
		if err:=rows.Scan(&entry.userID,&entry.generation,&entry.envelope);err!=nil { return nil,err }
		result=append(result,entry)
	}
	return result,rows.Err()
}

const activeMFAEnvelopes = "SELECT user_id,generation,secret_envelope FROM user_totp_credentials ORDER BY user_id"
const pendingMFAEnvelopes = "SELECT s.user_id,p.generation,p.secret_envelope FROM pending_totp_enrollments p JOIN sessions s ON s.id=p.session_id WHERE p.expires_at>statement_timestamp()"

func validateStoredMFAKeys(ctx context.Context,pool *pgxpool.Pool,key totpKeyConfig) error {
	tx,err:=pool.BeginTx(ctx,pgx.TxOptions{IsoLevel:pgx.RepeatableRead,AccessMode:pgx.ReadOnly})
	if err!=nil { return fmt.Errorf("validate MFA keys: %w",databaseError(err)) }
	defer tx.Rollback(ctx)
	for _,query:=range []string{activeMFAEnvelopes,pendingMFAEnvelopes} {
		entries,err:=readMFAEnvelopes(ctx,tx,query)
		if err!=nil { return fmt.Errorf("validate MFA keys (run migrations first): %w",databaseError(err)) }
		for _,entry:=range entries {
			secret,err:=key.open(entry.userID,entry.generation,entry.envelope)
			if err!=nil { return errors.New("stored MFA credential cannot be decrypted; restore configured encryption keys before startup") }
			clear(secret)
		}
	}
	return tx.Commit(ctx)
}

// Offline command. Stop every app instance first; back up DB and keyring.
// Re-encrypt in one transaction, retain generation and replay state, retire
// pending setups rather than migrating credentials not yet activated.
func rotateMFAKeys(ctx context.Context,pool *pgxpool.Pool,key totpKeyConfig) error {
	if key.ID==0 || len(key.Key)!=32 { return errors.New("rotation requires an active MFA key") }
	tx,err:=pool.Begin(ctx)
	if err!=nil { return databaseError(err) }
	defer tx.Rollback(ctx)
	if _,err:=tx.Exec(ctx,"LOCK TABLE pending_totp_enrollments,user_totp_credentials IN ACCESS EXCLUSIVE MODE NOWAIT");err!=nil { return fmt.Errorf("stop all application instances before rotation: %w",databaseError(err)) }
	entries,err:=readMFAEnvelopes(ctx,tx,activeMFAEnvelopes)
	if err!=nil { return databaseError(err) }
	rotated:=0
	for _,entry:=range entries {
		secret,err:=key.open(entry.userID,entry.generation,entry.envelope)
		if err!=nil { return errors.New("cannot decrypt existing MFA credential; rotation rolled back") }
		if binary.BigEndian.Uint32(entry.envelope[1:5])==key.ID { clear(secret); continue }
		envelope,err:=sealTOTPSecret(key.Key,key.ID,entry.userID,entry.generation,secret)
		clear(secret)
		if err!=nil { return errors.New("cannot encrypt MFA credential") }
		tag,err:=tx.Exec(ctx,"UPDATE user_totp_credentials SET secret_envelope=$1 WHERE user_id=$2 AND generation=$3",envelope,entry.userID,entry.generation)
		if err!=nil { return databaseError(err) }
		if tag.RowsAffected()!=1 { return errors.New("MFA credential changed; rotation rolled back") }
		rotated++
	}
	if _,err:=tx.Exec(ctx,"DELETE FROM pending_totp_enrollments");err!=nil { return databaseError(err) }
	if err:=tx.Commit(ctx);err!=nil { return databaseError(err) }
	log.Printf("MFA rotation committed: credentials_reencrypted=%d; pending enrollments cleared",rotated)
	return nil
}
