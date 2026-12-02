-- Temporary runtime compatibility, NOT a table definition.
-- These uniqueness invariants are still required by identity lookup,
-- ON CONFLICT, and concurrent writes. Removing them is a separate code task.
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users(email);
CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON users(username);
CREATE UNIQUE INDEX IF NOT EXISTS user_oauth_accounts_subject_unique ON user_oauth_accounts(provider, provider_user_id);
CREATE UNIQUE INDEX IF NOT EXISTS user_oauth_accounts_provider_unique ON user_oauth_accounts(user_id, provider);
CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_hash_unique ON sessions(token_hash);
CREATE UNIQUE INDEX IF NOT EXISTS reauthentication_proofs_token_hash_key ON reauthentication_proofs(token_hash);
CREATE UNIQUE INDEX IF NOT EXISTS pending_totp_enrollments_generation_key ON pending_totp_enrollments(generation);
CREATE UNIQUE INDEX IF NOT EXISTS user_totp_credentials_generation_key ON user_totp_credentials(generation);
CREATE UNIQUE INDEX IF NOT EXISTS mfa_login_proofs_generation_browser_hash_key ON mfa_login_proofs(generation, browser_hash);
CREATE UNIQUE INDEX IF NOT EXISTS workspaces_one_personal_idx ON workspaces(owner_user_id) WHERE kind = 'personal';
CREATE UNIQUE INDEX IF NOT EXISTS workspace_invitations_workspace_id_user_id_key ON workspace_invitations(workspace_id, user_id);
