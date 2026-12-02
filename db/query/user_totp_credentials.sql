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
-- Caller holds identity and generation locks.
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
), changed AS (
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
AND NOT EXISTS (SELECT 1 FROM user_totp_credentials other WHERE other.generation = p.generation)
ON CONFLICT (user_id) DO NOTHING
    RETURNING user_id
)
INSERT INTO security_events (user_id, event)
SELECT user_id, 'mfa.enabled' FROM changed;

-- name: DeleteUserTOTPCredential :execrows
WITH deleted AS (
    DELETE FROM user_totp_credentials
    WHERE user_id = sqlc.arg(user_id)::bigint AND generation = sqlc.arg(generation)::bytea
    RETURNING user_id, generation
), recovery AS (
    DELETE FROM totp_recovery_codes WHERE generation IN (SELECT generation FROM deleted)
), proofs AS (
    DELETE FROM mfa_login_proofs WHERE generation IN (SELECT generation FROM deleted)
), budgets AS (
    DELETE FROM mfa_verification_budgets WHERE user_id IN (SELECT user_id FROM deleted)
)
INSERT INTO security_events (user_id, event)
SELECT user_id, 'mfa.disabled' FROM deleted;
