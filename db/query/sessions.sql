-- name: CreateSession :one
INSERT INTO sessions (user_id, token_hash, expires_at, auth_method, user_agent, created_at, authenticated_at, last_seen_at, idle_expires_at, session_mode)
VALUES (sqlc.arg(user_id), sqlc.arg(token_hash),
    statement_timestamp() + CASE WHEN sqlc.arg(session_mode)::text = 'remembered' THEN interval '2160 hours' ELSE interval '12 hours' END,
    sqlc.arg(auth_method), sqlc.arg(user_agent), statement_timestamp(), statement_timestamp(),
    statement_timestamp(),
    statement_timestamp() + CASE WHEN sqlc.arg(session_mode)::text = 'remembered' THEN interval '720 hours' ELSE interval '30 minutes' END,
    sqlc.arg(session_mode)::text)
RETURNING *;

-- name: GetSessionUser :one
SELECT u.* FROM users AS u
WHERE u.id = (
    SELECT a.user_id FROM active_sessions AS a
    WHERE a.token_hash = sqlc.arg(token_hash)::bytea
);

-- name: GetActiveSession :one
SELECT s.* FROM sessions AS s
WHERE s.id = (
    SELECT a.id FROM active_sessions AS a
    WHERE a.token_hash = sqlc.arg(token_hash)::bytea
);

-- name: GetSessionByToken :one
SELECT s.* FROM sessions AS s WHERE s.token_hash = $1;

-- name: ListActiveSessions :many
SELECT s.* FROM sessions AS s
WHERE s.id IN (
    SELECT a.id FROM active_sessions AS a
    WHERE a.user_id = sqlc.arg(user_id)::bigint
)
ORDER BY s.last_seen_at DESC, s.id DESC;

-- name: RevokeSessionByID :execrows
UPDATE sessions AS s SET revoked_at = statement_timestamp(), revoke_reason = sqlc.arg(reason)
WHERE s.id = sqlc.arg(id) AND s.user_id = sqlc.arg(user_id)
AND s.id IN (SELECT a.id FROM active_sessions AS a);

-- name: RevokeOtherSessions :execrows
UPDATE sessions AS s SET revoked_at = statement_timestamp(), revoke_reason = 'revoked_by_user'
WHERE s.user_id = sqlc.arg(user_id) AND s.id <> sqlc.arg(current_id)
AND s.id IN (SELECT a.id FROM active_sessions AS a);

-- name: RevokeUserSessions :execrows
UPDATE sessions AS s SET revoked_at = statement_timestamp(), revoke_reason = sqlc.arg(reason)
WHERE s.user_id = sqlc.arg(user_id) AND s.id IN (SELECT a.id FROM active_sessions AS a);

-- name: TouchSession :exec
UPDATE sessions AS s SET last_seen_at = statement_timestamp(),
    idle_expires_at = LEAST(s.expires_at, statement_timestamp() +
        CASE WHEN s.session_mode = 'short' THEN interval '30 minutes'
             WHEN s.session_mode = 'remembered' AND s.expires_at = s.created_at + interval '2160 hours' THEN interval '720 hours'
             ELSE interval '24 hours' END)
WHERE s.id = sqlc.arg(id) AND s.id IN (SELECT a.id FROM active_sessions AS a)
AND s.last_seen_at <= statement_timestamp() - interval '60 seconds';
