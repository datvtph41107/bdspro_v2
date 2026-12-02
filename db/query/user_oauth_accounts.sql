-- name: GetOAuthAccount :one
SELECT * FROM user_oauth_accounts WHERE id = (
    SELECT id FROM user_oauth_accounts
    WHERE provider = sqlc.arg(provider)::text AND provider_user_id = sqlc.arg(provider_user_id)::text
);

-- name: GetUserOAuthAccount :one
SELECT * FROM user_oauth_accounts WHERE id = (
    SELECT id FROM user_oauth_accounts
    WHERE user_id = sqlc.arg(user_id)::bigint AND provider = sqlc.arg(provider)::text
);

-- name: CreateOAuthAccount :exec
WITH changed AS (
    INSERT INTO user_oauth_accounts (user_id, provider, provider_user_id)
VALUES (sqlc.arg(user_id)::bigint, sqlc.arg(provider)::text, sqlc.arg(provider_user_id)::text)
    RETURNING user_id, provider
)
INSERT INTO security_events (user_id, event)
SELECT user_id, 'google.linked' FROM changed WHERE provider = 'google';

-- name: GetSignInMethods :one
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
SELECT (u.password_hash IS NOT NULL)::boolean AS has_password,
    EXISTS (SELECT 1 FROM user_oauth_accounts o WHERE o.user_id = u.id AND o.provider = 'google') AS google_connected
FROM users u JOIN active_sessions s ON s.user_id = u.id
WHERE s.id = (SELECT id FROM active_sessions WHERE token_hash = sqlc.arg(token_hash)::bytea);

-- name: DeleteGoogleAccountWithPassword :execrows
WITH changed AS (
    DELETE FROM user_oauth_accounts o
WHERE o.id = sqlc.arg(id) AND o.user_id = sqlc.arg(user_id)
  AND o.provider = 'google' AND o.provider_user_id = sqlc.arg(provider_user_id)
  AND EXISTS (SELECT 1 FROM users u WHERE u.id = o.user_id
      AND u.password_hash IS NOT NULL)
    RETURNING user_id
)
INSERT INTO security_events (user_id, event)
SELECT user_id, 'google.unlinked' FROM changed;
