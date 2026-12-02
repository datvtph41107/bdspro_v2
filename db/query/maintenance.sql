-- name: PurgeSecurityEvents :execrows
DELETE FROM security_events WHERE ctid IN (SELECT ctid FROM security_events WHERE occurred_at<statement_timestamp()-interval '30 days' ORDER BY occurred_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeWorkspaceInvitations :execrows
DELETE FROM workspace_invitations WHERE ctid IN (SELECT ctid FROM workspace_invitations WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeAccountDeletionGuards :execrows
DELETE FROM account_deletion_guards WHERE ctid IN (SELECT ctid FROM account_deletion_guards WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeEmailVerifications :execrows
DELETE FROM email_verifications WHERE ctid IN (SELECT ctid FROM email_verifications WHERE (verified_user_id IS NOT NULL AND expires_at<=statement_timestamp()) OR (verified_user_id IS NULL AND sent_at<=statement_timestamp()-interval '24 hours') ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeGoogleOAuthRequests :execrows
DELETE FROM google_oauth_requests WHERE ctid IN (SELECT ctid FROM google_oauth_requests WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgePasswordResetLinks :execrows
DELETE FROM password_reset_links WHERE ctid IN (SELECT ctid FROM password_reset_links WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeReauthenticationProofs :execrows
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
DELETE FROM reauthentication_proofs WHERE ctid IN (SELECT ctid FROM reauthentication_proofs WHERE expires_at<=statement_timestamp() OR session_id NOT IN (SELECT id FROM active_sessions) LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeEmailChangeRequests :execrows
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
DELETE FROM email_change_requests WHERE ctid IN (SELECT ctid FROM email_change_requests WHERE expires_at<=statement_timestamp() OR session_id NOT IN (SELECT id FROM active_sessions) LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgePendingTOTPEnrollments :execrows
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
DELETE FROM pending_totp_enrollments WHERE ctid IN (SELECT ctid FROM pending_totp_enrollments WHERE expires_at<=statement_timestamp() OR session_id NOT IN (SELECT id FROM active_sessions) LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeMFALoginProofs :execrows
DELETE FROM mfa_login_proofs WHERE ctid IN (SELECT ctid FROM mfa_login_proofs WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeMFAVerificationBudgets :execrows
DELETE FROM mfa_verification_budgets WHERE ctid IN (SELECT ctid FROM mfa_verification_budgets WHERE window_ends_at<=statement_timestamp() LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeAuthRateLimits :execrows
DELETE FROM auth_rate_limits WHERE ctid IN (SELECT ctid FROM auth_rate_limits WHERE window_ends_at<=statement_timestamp() ORDER BY window_ends_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeSessions :one
WITH deleted AS (
    DELETE FROM sessions WHERE ctid IN (SELECT ctid FROM sessions WHERE expires_at<statement_timestamp()-interval '30 days' OR idle_expires_at<statement_timestamp()-interval '30 days' OR revoked_at<statement_timestamp()-interval '30 days' LIMIT 500 FOR UPDATE SKIP LOCKED)
    RETURNING id
), reauth AS (
    DELETE FROM reauthentication_proofs WHERE session_id IN (SELECT id FROM deleted)
), changes AS (
    DELETE FROM email_change_requests WHERE session_id IN (SELECT id FROM deleted)
), pending AS (
    DELETE FROM pending_totp_enrollments WHERE session_id IN (SELECT id FROM deleted)
), grants AS (
    DELETE FROM workspace_session_grants WHERE session_id IN (SELECT id FROM deleted)
)
SELECT count(*)::bigint AS affected FROM deleted;
