-- name: CreateTOTPRecoveryCode :execrows
-- Caller must hold the canonical user lock and authorize activation/regeneration.
-- Issue the full set atomically; do not return raw codes before commit.
INSERT INTO totp_recovery_codes (generation, code_hash)
SELECT c.generation, sqlc.arg(code_hash)::bytea
FROM user_totp_credentials c
WHERE c.user_id = sqlc.arg(user_id)::bigint
  AND c.generation = sqlc.arg(generation)::bytea;

-- name: ConsumeTOTPRecoveryCode :execrows
-- Primary authentication and the shared MFA verification budget must be
-- satisfied; consume and the protected action commit together.
DELETE FROM totp_recovery_codes r
USING user_totp_credentials c
WHERE r.generation = c.generation
  AND c.user_id = sqlc.arg(user_id)::bigint
  AND c.generation = sqlc.arg(generation)::bytea
  AND r.code_hash = sqlc.arg(code_hash)::bytea;

-- name: DeleteTOTPRecoveryCodes :execrows
-- Regenerate under the same user lock and transaction as replacement inserts.
DELETE FROM totp_recovery_codes r
USING user_totp_credentials c
WHERE r.generation = c.generation
  AND c.user_id = sqlc.arg(user_id)::bigint
  AND c.generation = sqlc.arg(generation)::bytea;

-- name: CountTOTPRecoveryCodes :one
SELECT count(*) FROM totp_recovery_codes r
JOIN user_totp_credentials c ON c.generation = r.generation
WHERE c.user_id = sqlc.arg(user_id)::bigint
  AND c.generation = sqlc.arg(generation)::bytea;
