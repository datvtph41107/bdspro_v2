-- name: CreateVerifiedUser :one
INSERT INTO users (display_name, email, password_hash, email_verified_at, username)
VALUES (sqlc.arg(display_name), sqlc.arg(email), sqlc.narg(password_hash), NOW(), sqlc.narg(username))
RETURNING *;

-- name: GetUserByEmail :one
SELECT * FROM users WHERE email = $1;

-- name: GetUserByID :one
SELECT * FROM users WHERE id = $1;

-- name: UpdateUserPassword :exec
UPDATE users SET password_hash = sqlc.narg(password_hash), updated_at = NOW()
WHERE id = sqlc.arg(id);

-- name: GetUserByUsername :one
SELECT * FROM users WHERE username = sqlc.narg(username);

-- name: AssignUsername :execrows
UPDATE users SET username = sqlc.narg(username), updated_at = NOW()
WHERE id = sqlc.arg(id) AND username IS NULL;
