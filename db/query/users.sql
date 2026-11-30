-- name: CreateVerifiedUser :one
INSERT INTO users (display_name, email, password_hash, email_verified_at)
VALUES (sqlc.arg(display_name), sqlc.arg(email), sqlc.narg(password_hash), NOW())
RETURNING *;

-- name: GetUserByEmail :one
SELECT * FROM users WHERE email = $1;

-- name: GetUserByID :one
SELECT * FROM users WHERE id = $1;

-- name: UpdateUserPassword :exec
UPDATE users SET password_hash = sqlc.narg(password_hash), updated_at = NOW()
WHERE id = sqlc.arg(id);
