-- name: PutMFALoginProof :execrows
-- Issue only after primary auth under the identity lock. New proof supersedes
-- the previous one for this credential and browser; it never resets budget.
INSERT INTO mfa_login_proofs
(token_hash,generation,browser_hash,primary_method,google_subject,stay_signed_in,transport,created_at,expires_at)
SELECT sqlc.arg(token_hash)::bytea,c.generation,sqlc.arg(browser_hash)::bytea,
    sqlc.arg(primary_method)::text,sqlc.arg(google_subject)::text,
    sqlc.arg(stay_signed_in)::boolean,sqlc.arg(transport)::text,
    statement_timestamp(),statement_timestamp()+interval '5 minutes'
FROM user_totp_credentials c
WHERE c.user_id = sqlc.arg(user_id)::bigint
  AND c.generation = sqlc.arg(generation)::bytea
ON CONFLICT (generation,browser_hash) DO UPDATE
SET token_hash=EXCLUDED.token_hash,primary_method=EXCLUDED.primary_method,
    google_subject=EXCLUDED.google_subject,stay_signed_in=EXCLUDED.stay_signed_in,
    transport=EXCLUDED.transport,created_at=EXCLUDED.created_at,expires_at=EXCLUDED.expires_at;

-- name: GetMFALoginProof :one
-- Discovery only. Re-read after acquiring provider (if applicable) and email
-- identity locks; recheck current credential and primary-method policy.
SELECT c.user_id,p.generation,p.primary_method,p.google_subject,p.stay_signed_in,p.expires_at
FROM mfa_login_proofs p
JOIN user_totp_credentials c ON c.generation=p.generation
WHERE p.token_hash=sqlc.arg(token_hash)::bytea
  AND p.browser_hash=sqlc.arg(browser_hash)::bytea
  AND p.transport=sqlc.arg(transport)::text
  AND p.expires_at>statement_timestamp();

-- name: ConsumeMFALoginProof :execrows
-- Consume in the same transaction as factor consumption, deferred provider
-- association if applicable, and session creation. Exactly one row required.
DELETE FROM mfa_login_proofs p
USING user_totp_credentials c
WHERE c.generation=p.generation
  AND c.user_id=sqlc.arg(user_id)::bigint
  AND p.generation=sqlc.arg(generation)::bytea
  AND p.token_hash=sqlc.arg(token_hash)::bytea
  AND p.browser_hash=sqlc.arg(browser_hash)::bytea
  AND p.transport=sqlc.arg(transport)::text
  AND p.expires_at>statement_timestamp();

-- name: DeleteUserMFALoginProofs :execrows
-- Called under the identity lock on primary credential or policy changes.
DELETE FROM mfa_login_proofs p
USING user_totp_credentials c
WHERE p.generation=c.generation AND c.user_id=$1;

-- name: DeleteExpiredMFALoginProofs :execrows
DELETE FROM mfa_login_proofs WHERE expires_at<=statement_timestamp();
