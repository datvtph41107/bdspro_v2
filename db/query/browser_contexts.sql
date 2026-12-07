-- name: GetBrowserContextSession :one
SELECT s.* FROM browser_contexts b JOIN sessions s ON s.id=b.session_id
WHERE b.context_hash=sqlc.arg(context_hash)::bytea;

-- name: BindBrowserContext :exec
-- Caller holds the context advisory lock and has revoked the prior session.
INSERT INTO browser_contexts(context_hash,session_id)
VALUES(sqlc.arg(context_hash)::bytea,sqlc.arg(session_id)::bigint)
ON CONFLICT(context_hash) DO UPDATE SET session_id=EXCLUDED.session_id,updated_at=statement_timestamp();

-- name: GetBoundBrowserSession :one
-- The context alone cannot authorize. Match the one opaque credential as
-- well as the canonical binding. Retain ended rows for status diagnostics.
SELECT s.* FROM browser_contexts b JOIN sessions s ON s.id=b.session_id
WHERE b.context_hash=sqlc.arg(context_hash)::bytea
  AND s.token_hash=sqlc.arg(token_hash)::bytea;

-- name: GetBoundBrowserCandidate :one
SELECT s.id,s.created_at,s.session_mode,u.id AS user_id,u.email,u.display_name
FROM browser_contexts b JOIN sessions s ON s.id=b.session_id JOIN users u ON u.id=s.user_id
WHERE b.context_hash=sqlc.arg(context_hash)::bytea
  AND s.token_hash=sqlc.arg(token_hash)::bytea
  AND s.revoked_at IS NULL
  AND s.expires_at>statement_timestamp()
  AND s.idle_expires_at>statement_timestamp()
  AND u.email_verified_at IS NOT NULL;
