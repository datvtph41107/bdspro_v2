-- Drop runtime objects, not application table data.
DROP VIEW IF EXISTS active_sessions;
-- CASCADE here removes only triggers owned by these two functions.
DROP FUNCTION IF EXISTS bdspro_cleanup_deleted_owner() CASCADE;
DROP FUNCTION IF EXISTS record_iam_security_event() CASCADE;
DROP INDEX IF EXISTS users_email_unique;
DROP INDEX IF EXISTS users_username_unique;
DROP INDEX IF EXISTS user_oauth_accounts_subject_unique;
DROP INDEX IF EXISTS user_oauth_accounts_provider_unique;
DROP INDEX IF EXISTS sessions_token_hash_unique;
DROP INDEX IF EXISTS reauthentication_proofs_token_hash_key;
DROP INDEX IF EXISTS pending_totp_enrollments_generation_key;
DROP INDEX IF EXISTS user_totp_credentials_generation_key;
DROP INDEX IF EXISTS mfa_login_proofs_generation_browser_hash_key;
DROP INDEX IF EXISTS workspaces_one_personal_idx;
DROP INDEX IF EXISTS workspace_invitations_workspace_id_user_id_key;
