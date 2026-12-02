-- name: ListActiveMFAEnvelopes :many
SELECT user_id, generation, secret_envelope
FROM user_totp_credentials ORDER BY user_id;

-- name: ListPendingMFAEnvelopes :many
SELECT s.user_id, p.generation, p.secret_envelope
FROM pending_totp_enrollments p JOIN sessions s ON s.id = p.session_id
WHERE p.expires_at > statement_timestamp();

-- name: RotateMFAEnvelope :execrows
UPDATE user_totp_credentials SET secret_envelope = sqlc.arg(secret_envelope)::bytea
WHERE user_id = sqlc.arg(user_id)::bigint AND generation = sqlc.arg(generation)::bytea;

-- name: ClearPendingMFAEnrollments :exec
DELETE FROM pending_totp_enrollments;
