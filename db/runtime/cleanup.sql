-- Transitional replacement for the previous ON DELETE CASCADE behavior.
-- No foreign keys; the runtime adapter can be detached before table DDL.
CREATE OR REPLACE FUNCTION bdspro_cleanup_deleted_owner() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_TABLE_NAME = 'users' THEN
        DELETE FROM email_verifications WHERE verified_user_id = OLD.id;
        DELETE FROM workspace_invitations WHERE user_id = OLD.id;
        DELETE FROM notification_preferences WHERE user_id = OLD.id;
    ELSIF TG_TABLE_NAME = 'sessions' THEN
        DELETE FROM reauthentication_proofs WHERE session_id = OLD.id;
        DELETE FROM email_change_requests WHERE session_id = OLD.id;
        DELETE FROM pending_totp_enrollments WHERE session_id = OLD.id;
        DELETE FROM workspace_session_grants WHERE session_id = OLD.id;
    ELSIF TG_TABLE_NAME = 'user_totp_credentials' THEN
        DELETE FROM totp_recovery_codes WHERE generation = OLD.generation;
        DELETE FROM mfa_login_proofs WHERE generation = OLD.generation;
        DELETE FROM mfa_verification_budgets WHERE user_id = OLD.user_id;
    ELSIF TG_TABLE_NAME = 'workspaces' THEN
        DELETE FROM workspace_memberships WHERE workspace_id = OLD.id;
        DELETE FROM workspace_invitations WHERE workspace_id = OLD.id;
        DELETE FROM workspace_session_grants WHERE workspace_id = OLD.id;
    END IF;
    RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS bdspro_cleanup_users ON users;
CREATE TRIGGER bdspro_cleanup_users AFTER DELETE ON users
FOR EACH ROW EXECUTE FUNCTION bdspro_cleanup_deleted_owner();

DROP TRIGGER IF EXISTS bdspro_cleanup_sessions ON sessions;
CREATE TRIGGER bdspro_cleanup_sessions AFTER DELETE ON sessions
FOR EACH ROW EXECUTE FUNCTION bdspro_cleanup_deleted_owner();

DROP TRIGGER IF EXISTS bdspro_cleanup_user_totp_credentials ON user_totp_credentials;
CREATE TRIGGER bdspro_cleanup_user_totp_credentials AFTER DELETE ON user_totp_credentials
FOR EACH ROW EXECUTE FUNCTION bdspro_cleanup_deleted_owner();

DROP TRIGGER IF EXISTS bdspro_cleanup_workspaces ON workspaces;
CREATE TRIGGER bdspro_cleanup_workspaces AFTER DELETE ON workspaces
FOR EACH ROW EXECUTE FUNCTION bdspro_cleanup_deleted_owner();
