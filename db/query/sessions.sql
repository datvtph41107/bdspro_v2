-- name: CreateSession :exec
INSERT INTO sessions (user_id, token_hash, expires_at, auth_method, user_agent, created_at, authenticated_at, last_seen_at, idle_expires_at)
VALUES (sqlc.arg(user_id), sqlc.arg(token_hash), sqlc.arg(expires_at)::timestamptz,
    sqlc.arg(auth_method), sqlc.arg(user_agent), statement_timestamp(), statement_timestamp(),
    statement_timestamp(), LEAST(sqlc.arg(expires_at)::timestamptz, statement_timestamp() + interval '24 hours'));

-- name: GetSessionUser :one
SELECT * FROM users WHERE id = (SELECT user_id FROM active_sessions WHERE token_hash = $1);

-- name: GetActiveSession :one
SELECT * FROM sessions WHERE id = (SELECT id FROM active_sessions WHERE token_hash = $1);

-- name: GetSessionByToken :one
SELECT * FROM sessions WHERE token_hash = $1;

-- name: ListActiveSessions :many
SELECT * FROM sessions WHERE id IN (SELECT id FROM active_sessions WHERE user_id = $1)
ORDER BY last_seen_at DESC, id DESC;

-- name: RevokeSessionByID :execrows
UPDATE sessions SET revoked_at = statement_timestamp(), revoke_reason = sqlc.arg(reason)
WHERE id = sqlc.arg(id) AND user_id = sqlc.arg(user_id)
AND id IN (SELECT id FROM active_sessions);

-- name: RevokeOtherSessions :execrows
UPDATE sessions SET revoked_at = statement_timestamp(), revoke_reason = 'revoked_by_user'
WHERE user_id = sqlc.arg(user_id) AND id <> sqlc.arg(current_id)
AND id IN (SELECT id FROM active_sessions);

-- name: RevokeUserSessions :execrows
UPDATE sessions SET revoked_at = statement_timestamp(), revoke_reason = sqlc.arg(reason)
WHERE user_id = sqlc.arg(user_id) AND id IN (SELECT id FROM active_sessions);

-- name: TouchSession :exec
UPDATE sessions SET last_seen_at = statement_timestamp(),
    idle_expires_at = LEAST(expires_at, statement_timestamp() + interval '24 hours')
WHERE id = sqlc.arg(id) AND id IN (SELECT id FROM active_sessions)
AND last_seen_at <= statement_timestamp() - interval '60 seconds';
