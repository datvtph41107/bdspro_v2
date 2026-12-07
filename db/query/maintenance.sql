-- name: PurgeSecurityEvents :execrows
DELETE FROM security_events WHERE id IN (SELECT id FROM security_events WHERE occurred_at<statement_timestamp()-interval '30 days' ORDER BY occurred_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeWorkspaceInvitations :execrows
DELETE FROM workspace_invitations WHERE id IN (SELECT id FROM workspace_invitations WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeAccountDeletionGuards :execrows
DELETE FROM account_deletion_guards WHERE identity_hash IN (SELECT identity_hash FROM account_deletion_guards WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeEmailVerifications :execrows
DELETE FROM email_verifications WHERE email IN (SELECT email FROM email_verifications WHERE (verified_user_id IS NOT NULL AND expires_at<=statement_timestamp()) OR (verified_user_id IS NULL AND sent_at<=statement_timestamp()-interval '24 hours') ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeGoogleOAuthRequests :execrows
DELETE FROM google_oauth_requests WHERE state_hash IN (SELECT state_hash FROM google_oauth_requests WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgePasswordResetLinks :execrows
DELETE FROM password_reset_links WHERE user_id IN (SELECT user_id FROM password_reset_links WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeReauthenticationProofs :execrows
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
DELETE FROM reauthentication_proofs WHERE (session_id, purpose) IN (SELECT session_id, purpose FROM reauthentication_proofs WHERE expires_at<=statement_timestamp() OR session_id NOT IN (SELECT id FROM active_sessions) LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeEmailChangeRequests :execrows
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
DELETE FROM email_change_requests WHERE session_id IN (SELECT session_id FROM email_change_requests WHERE expires_at<=statement_timestamp() OR session_id NOT IN (SELECT id FROM active_sessions) LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgePendingTOTPEnrollments :execrows
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
DELETE FROM pending_totp_enrollments WHERE session_id IN (SELECT session_id FROM pending_totp_enrollments WHERE expires_at<=statement_timestamp() OR session_id NOT IN (SELECT id FROM active_sessions) LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeMFALoginProofs :execrows
DELETE FROM mfa_login_proofs WHERE token_hash IN (SELECT token_hash FROM mfa_login_proofs WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeMFAVerificationBudgets :execrows
DELETE FROM mfa_verification_budgets WHERE user_id IN (SELECT user_id FROM mfa_verification_budgets WHERE window_ends_at<=statement_timestamp() LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeAuthRateLimits :execrows
DELETE FROM auth_rate_limits WHERE bucket_hash IN (SELECT bucket_hash FROM auth_rate_limits WHERE window_ends_at<=statement_timestamp() ORDER BY window_ends_at LIMIT 500 FOR UPDATE SKIP LOCKED);

-- name: PurgeSessions :one
WITH deleted AS (
    DELETE FROM sessions WHERE id IN (SELECT id FROM sessions WHERE expires_at<statement_timestamp()-interval '30 days' OR idle_expires_at<statement_timestamp()-interval '30 days' OR revoked_at<statement_timestamp()-interval '30 days' LIMIT 500 FOR UPDATE SKIP LOCKED)
    RETURNING id
), reauth AS (
    DELETE FROM reauthentication_proofs WHERE session_id IN (SELECT id FROM deleted)
), changes AS (
    DELETE FROM email_change_requests WHERE session_id IN (SELECT id FROM deleted)
), pending AS (
    DELETE FROM pending_totp_enrollments WHERE session_id IN (SELECT id FROM deleted)
), grants AS (
    DELETE FROM workspace_session_grants WHERE session_id IN (SELECT id FROM deleted)
), contexts AS (
    DELETE FROM browser_contexts WHERE session_id IN (SELECT id FROM deleted)
)
SELECT count(*)::bigint AS affected FROM deleted;
