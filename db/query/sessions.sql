-- name: CreateSession :one
INSERT INTO sessions (user_id, token_hash, expires_at, auth_method, user_agent, created_at, authenticated_at, last_seen_at, idle_expires_at, session_mode, second_factor, idle_timeout_seconds)
VALUES (sqlc.arg(user_id), sqlc.arg(token_hash),
    statement_timestamp() + CASE WHEN sqlc.arg(session_mode)::text = 'remembered' THEN interval '2160 hours' ELSE interval '12 hours' END,
    sqlc.arg(auth_method), sqlc.arg(user_agent), statement_timestamp(), statement_timestamp(),
    statement_timestamp(),
    statement_timestamp() + CASE WHEN sqlc.arg(session_mode)::text = 'remembered' THEN interval '720 hours' ELSE interval '30 minutes' END,
    sqlc.arg(session_mode)::text, sqlc.arg(second_factor)::text,
    CASE WHEN sqlc.arg(session_mode)::text = 'remembered' THEN 2592000 ELSE 1800 END)
RETURNING *;

-- name: GetSessionUser :one
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
SELECT u.* FROM users AS u
WHERE u.id = (
    SELECT a.user_id FROM active_sessions AS a
    WHERE a.token_hash = sqlc.arg(token_hash)::bytea
);

-- name: GetActiveSession :one
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
SELECT s.* FROM sessions AS s
WHERE s.id = (
    SELECT a.id FROM active_sessions AS a
    WHERE a.token_hash = sqlc.arg(token_hash)::bytea
);

-- name: GetSessionByToken :one
SELECT s.* FROM sessions s WHERE s.id = (SELECT id FROM sessions WHERE token_hash = sqlc.arg(token_hash)::bytea);

-- name: ListActiveSessions :many
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
SELECT s.* FROM sessions AS s
WHERE s.id IN (
    SELECT a.id FROM active_sessions AS a
    WHERE a.user_id = sqlc.arg(user_id)::bigint
)
ORDER BY s.last_seen_at DESC, s.id DESC;

-- name: RevokeSessionByID :execrows
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
), changed AS (
    UPDATE sessions AS s SET revoked_at = statement_timestamp(), revoke_reason = sqlc.arg(reason)::text
WHERE s.id = sqlc.arg(id) AND s.user_id = sqlc.arg(user_id)
AND s.id IN (SELECT a.id FROM active_sessions AS a)
    RETURNING user_id
)
INSERT INTO security_events (user_id, event)
SELECT user_id, 'session.revoked' FROM changed;

-- name: RevokeOtherSessions :execrows
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
), changed AS (
    UPDATE sessions AS s SET revoked_at = statement_timestamp(), revoke_reason = 'revoked_by_user'
WHERE s.user_id = sqlc.arg(user_id) AND s.id <> sqlc.arg(current_id)
AND s.id IN (SELECT a.id FROM active_sessions AS a)
    RETURNING user_id
)
INSERT INTO security_events (user_id, event)
SELECT user_id, 'session.revoked' FROM changed;

-- name: RevokeUserSessions :execrows
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
), changed AS (
    UPDATE sessions AS s SET revoked_at = statement_timestamp(), revoke_reason = sqlc.arg(reason)::text
WHERE s.user_id = sqlc.arg(user_id) AND s.id IN (SELECT a.id FROM active_sessions AS a)
    RETURNING user_id
)
INSERT INTO security_events (user_id, event)
SELECT user_id, 'session.revoked' FROM changed;

-- name: TouchSession :exec
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
UPDATE sessions AS s SET last_seen_at = statement_timestamp(),
    idle_expires_at = LEAST(s.expires_at, statement_timestamp() +
        make_interval(secs => s.idle_timeout_seconds))
WHERE s.id = sqlc.arg(id) AND s.id IN (SELECT a.id FROM active_sessions AS a)
AND s.last_seen_at <= statement_timestamp() - interval '60 seconds';
