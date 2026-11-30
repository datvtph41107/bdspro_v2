-- name: CreateSession :exec
INSERT INTO sessions (user_id, token_hash, expires_at)
VALUES (sqlc.arg(user_id), sqlc.arg(token_hash), sqlc.arg(expires_at));

-- name: GetSessionUser :one
SELECT * FROM users
WHERE id = (SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > NOW())
AND email_verified_at IS NOT NULL;

-- name: DeleteSession :exec
DELETE FROM sessions WHERE token_hash = $1;

-- name: DeleteUserSessions :exec
DELETE FROM sessions WHERE user_id = $1;
