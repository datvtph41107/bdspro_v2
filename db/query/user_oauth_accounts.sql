-- name: GetOAuthAccount :one
SELECT * FROM user_oauth_accounts
WHERE provider = sqlc.arg(provider) AND provider_user_id = sqlc.arg(provider_user_id);

-- name: GetUserOAuthAccount :one
SELECT * FROM user_oauth_accounts
WHERE user_id = sqlc.arg(user_id) AND provider = sqlc.arg(provider);

-- name: CreateOAuthAccount :exec
INSERT INTO user_oauth_accounts (user_id, provider, provider_user_id)
VALUES (sqlc.arg(user_id), sqlc.arg(provider), sqlc.arg(provider_user_id));

-- name: GetSignInMethods :one
SELECT (u.password_hash IS NOT NULL)::boolean AS has_password,
    EXISTS (SELECT 1 FROM user_oauth_accounts o WHERE o.user_id = u.id AND o.provider = 'google') AS google_connected
FROM users u JOIN active_sessions s ON s.user_id = u.id
WHERE s.token_hash = $1;

-- name: DeleteGoogleAccountWithPassword :execrows
DELETE FROM user_oauth_accounts o
WHERE o.id = sqlc.arg(id) AND o.user_id = sqlc.arg(user_id)
  AND o.provider = 'google' AND o.provider_user_id = sqlc.arg(provider_user_id)
  AND EXISTS (SELECT 1 FROM users u WHERE u.id = o.user_id
      AND u.password_hash IS NOT NULL);
