-- name: GetOAuthAccount :one
SELECT * FROM user_oauth_accounts
WHERE provider = sqlc.arg(provider) AND provider_user_id = sqlc.arg(provider_user_id);

-- name: GetUserOAuthAccount :one
SELECT * FROM user_oauth_accounts
WHERE user_id = sqlc.arg(user_id) AND provider = sqlc.arg(provider);

-- name: CreateOAuthAccount :exec
INSERT INTO user_oauth_accounts (user_id, provider, provider_user_id)
VALUES (sqlc.arg(user_id), sqlc.arg(provider), sqlc.arg(provider_user_id));
