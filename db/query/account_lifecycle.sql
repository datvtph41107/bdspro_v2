-- name: DeletePersonalWorkspaces :exec
WITH deleted AS (
    DELETE FROM workspaces WHERE owner_user_id=sqlc.arg(user_id)::bigint AND kind='personal'
    RETURNING id
), members AS (
    DELETE FROM workspace_memberships WHERE workspace_id IN (SELECT id FROM deleted)
    RETURNING user_id
), recorded AS (
    INSERT INTO security_events (user_id, event)
    SELECT user_id, 'workspace.membership_removed' FROM members
), invitations AS (
    DELETE FROM workspace_invitations WHERE workspace_id IN (SELECT id FROM deleted)
)
DELETE FROM workspace_session_grants WHERE workspace_id IN (SELECT id FROM deleted);

-- name: DeleteAccountOAuthRequests :exec
DELETE FROM google_oauth_requests WHERE session_hash IN (SELECT token_hash FROM sessions WHERE user_id=sqlc.arg(user_id)::bigint);

-- name: DeleteAccountOAuthMappings :exec
WITH changed AS (
    DELETE FROM user_oauth_accounts WHERE user_id=sqlc.arg(user_id)::bigint
    RETURNING user_id, provider
)
INSERT INTO security_events (user_id, event)
SELECT user_id, 'google.unlinked' FROM changed WHERE provider = 'google';

-- name: DeleteAccountProfile :exec
DELETE FROM user_profiles WHERE user_id=sqlc.arg(user_id)::bigint;

-- name: DeleteAccountSessions :exec
WITH deleted AS (
    DELETE FROM sessions WHERE user_id=sqlc.arg(user_id)::bigint
    RETURNING id
), reauth AS (
    DELETE FROM reauthentication_proofs WHERE session_id IN (SELECT id FROM deleted)
), changes AS (
    DELETE FROM email_change_requests WHERE session_id IN (SELECT id FROM deleted)
), pending AS (
    DELETE FROM pending_totp_enrollments WHERE session_id IN (SELECT id FROM deleted)
), contexts AS (
    DELETE FROM browser_contexts WHERE session_id IN (SELECT id FROM deleted)
)
DELETE FROM workspace_session_grants WHERE session_id IN (SELECT id FROM deleted);

-- name: DeleteCanonicalUser :execrows
WITH deleted AS (
    -- Last-line integrity guard: do not erase identity while an ownership
    -- or membership reference survives, including malformed legacy rows.
    -- Caller already holds the user row lock and has removed personal data.
    DELETE FROM users u WHERE u.id = sqlc.arg(id)::bigint
      AND NOT EXISTS (SELECT 1 FROM workspaces w WHERE w.owner_user_id = u.id)
      AND NOT EXISTS (SELECT 1 FROM workspace_memberships m WHERE m.user_id = u.id)
    RETURNING id
), verifications AS (
    DELETE FROM email_verifications WHERE verified_user_id IN (SELECT id FROM deleted)
), invitations AS (
    DELETE FROM workspace_invitations WHERE user_id IN (SELECT id FROM deleted)
), preferences AS (
    DELETE FROM notification_preferences WHERE user_id IN (SELECT id FROM deleted)
), budgets AS (
    -- Normally removed with the MFA generation; also clean an orphaned
    -- per-user budget when no active credential remains.
    DELETE FROM mfa_verification_budgets WHERE user_id IN (SELECT id FROM deleted)
)
INSERT INTO security_events (user_id, event)
SELECT id, 'account.deleted' FROM deleted;

-- name: PutAccountDeletionGuard :exec
INSERT INTO account_deletion_guards(identity_hash,expires_at) VALUES(sqlc.arg(identity_hash)::bytea,statement_timestamp()+interval '10 minutes')
ON CONFLICT(identity_hash) DO UPDATE SET expires_at=EXCLUDED.expires_at;

-- name: AccountDeletionGuardActive :one
SELECT EXISTS(SELECT 1 FROM account_deletion_guards WHERE identity_hash=sqlc.arg(identity_hash)::bytea AND expires_at>statement_timestamp()) AS active;


-- name: LockUserForDeletion :one
SELECT id FROM users WHERE id = $1 FOR UPDATE;
