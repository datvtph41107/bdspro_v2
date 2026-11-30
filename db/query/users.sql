
-- name: CreateUser :one
INSERT INTO users (
    display_name,
    email,
    password
) VALUES (
    $1,
    $2,
    $3
)
RETURNING
    id,
    display_name,
    email,
    email_verified_at,
    created_at,
    updated_at;

-- name: GetUserByEmail :one
SELECT
    id,
    display_name,
    email,
    password,
    email_verified_at,
    created_at,
    updated_at
FROM users
WHERE email = $1;
