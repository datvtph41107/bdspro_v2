-- name: PutPendingTOTPEnrollment :execrows
-- Caller must have fresh password authorization under the canonical identity lock.
-- This operation alone does not authorize enrollment or enable MFA.
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
INSERT INTO pending_totp_enrollments (session_id, generation, secret_envelope, created_at, expires_at)
SELECT s.id, sqlc.arg(generation)::bytea, sqlc.arg(secret_envelope)::bytea,
    statement_timestamp(),
    LEAST(statement_timestamp() + interval '5 minutes', s.expires_at, s.idle_expires_at)
FROM sessions AS s JOIN users AS u ON u.id = s.user_id
WHERE s.id = sqlc.arg(session_id)::bigint AND u.password_hash IS NOT NULL
AND s.id IN (SELECT a.id FROM active_sessions AS a)
ON CONFLICT (session_id) DO UPDATE
SET generation = EXCLUDED.generation, secret_envelope = EXCLUDED.secret_envelope,
    created_at = EXCLUDED.created_at, expires_at = EXCLUDED.expires_at;

-- name: GetPendingTOTPEnrollment :one
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
SELECT p.* FROM pending_totp_enrollments AS p
WHERE p.session_id = sqlc.arg(session_id)::bigint
AND p.generation = sqlc.arg(generation)::bytea
AND p.expires_at > statement_timestamp()
AND p.session_id IN (SELECT a.id FROM active_sessions AS a);

-- name: DeletePendingTOTPEnrollment :execrows
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
DELETE FROM pending_totp_enrollments AS p
WHERE p.session_id = sqlc.arg(session_id)::bigint
AND p.generation = sqlc.arg(generation)::bytea
AND p.session_id IN (SELECT a.id FROM active_sessions AS a);

-- name: DeleteUserPendingTOTPEnrollments :execrows
DELETE FROM pending_totp_enrollments p
USING sessions s
WHERE p.session_id=s.id AND s.user_id=$1;
