-- name: GetUserTOTPCredential :one
SELECT * FROM user_totp_credentials WHERE user_id = $1;

-- name: ConsumeTOTPStep :execrows
-- Caller must verify the code and the credential generation under the
-- canonical identity lock. Consume and the protected action commit together.
UPDATE user_totp_credentials
SET last_used_step = sqlc.arg(step)::bigint
WHERE user_id = sqlc.arg(user_id)::bigint
  AND generation = sqlc.arg(generation)::bytea
  AND last_used_step < sqlc.arg(step)::bigint;

-- name: ActivatePendingTOTPCredential :execrows
-- Caller verifies the pending secret and initial TOTP under the identity lock.
INSERT INTO user_totp_credentials(user_id,generation,secret_envelope,last_used_step)
SELECT s.user_id,p.generation,p.secret_envelope,sqlc.arg(step)::bigint
FROM pending_totp_enrollments p
JOIN sessions s ON s.id=p.session_id
JOIN users u ON u.id=s.user_id
WHERE p.session_id=sqlc.arg(session_id)::bigint
  AND p.generation=sqlc.arg(generation)::bytea
  AND p.expires_at>statement_timestamp()
  AND u.password_hash IS NOT NULL
  AND s.id IN (SELECT a.id FROM active_sessions a)
ON CONFLICT (user_id) DO NOTHING;

-- name: DeleteUserTOTPCredential :execrows
-- Require fresh password and factor consumption under the identity lock.
-- Cascades recovery hashes, intermediate login proofs and credential budget.
DELETE FROM user_totp_credentials
WHERE user_id = sqlc.arg(user_id)::bigint
  AND generation = sqlc.arg(generation)::bytea;
