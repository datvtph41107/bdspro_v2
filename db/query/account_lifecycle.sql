-- name: DeletePersonalWorkspaces :exec
DELETE FROM workspaces WHERE owner_user_id=sqlc.arg(user_id)::bigint AND kind='personal';

-- name: DeleteAccountOAuthRequests :exec
DELETE FROM google_oauth_requests WHERE session_hash IN (SELECT token_hash FROM sessions WHERE user_id=sqlc.arg(user_id)::bigint);

-- name: DeleteAccountOAuthMappings :exec
DELETE FROM user_oauth_accounts WHERE user_id=sqlc.arg(user_id)::bigint;

-- name: DeleteAccountProfile :exec
DELETE FROM user_profiles WHERE user_id=sqlc.arg(user_id)::bigint;

-- name: DeleteAccountSessions :exec
DELETE FROM sessions WHERE user_id=sqlc.arg(user_id)::bigint;

-- name: DeleteCanonicalUser :execrows
DELETE FROM users WHERE id=sqlc.arg(id)::bigint;

-- name: PutAccountDeletionGuard :exec
INSERT INTO account_deletion_guards(identity_hash,expires_at) VALUES(sqlc.arg(identity_hash)::bytea,statement_timestamp()+interval '10 minutes')
ON CONFLICT(identity_hash) DO UPDATE SET expires_at=EXCLUDED.expires_at;

-- name: AccountDeletionGuardActive :one
SELECT EXISTS(SELECT 1 FROM account_deletion_guards WHERE identity_hash=sqlc.arg(identity_hash)::bytea AND expires_at>statement_timestamp()) AS active;

