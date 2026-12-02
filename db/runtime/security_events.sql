-- Existing committed security history behavior, outside table definitions.
CREATE OR REPLACE FUNCTION record_iam_security_event() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_TABLE_NAME='users' THEN
        IF TG_OP='INSERT' THEN
            INSERT INTO security_events(user_id,event) VALUES(NEW.id,'account.created');
        ELSIF TG_OP='DELETE' THEN
            INSERT INTO security_events(user_id,event) VALUES(OLD.id,'account.deleted');
        ELSE
            IF NEW.password_hash IS DISTINCT FROM OLD.password_hash THEN
                INSERT INTO security_events(user_id,event) VALUES(NEW.id,'password.changed');
            END IF;
            IF NEW.email IS DISTINCT FROM OLD.email THEN
                INSERT INTO security_events(user_id,event) VALUES(NEW.id,'email.changed');
            END IF;
        END IF;
    ELSIF TG_TABLE_NAME='sessions' THEN
        IF TG_OP='INSERT' THEN
            INSERT INTO security_events(user_id,event) VALUES(NEW.user_id,'authentication.succeeded');
        ELSIF OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL THEN
            INSERT INTO security_events(user_id,event) VALUES(NEW.user_id,'session.revoked');
        END IF;
    ELSIF TG_TABLE_NAME='user_oauth_accounts' THEN
        IF TG_OP='INSERT' THEN
            IF NEW.provider='google' THEN INSERT INTO security_events(user_id,event) VALUES(NEW.user_id,'google.linked'); END IF;
        ELSE
            IF OLD.provider='google' THEN INSERT INTO security_events(user_id,event) VALUES(OLD.user_id,'google.unlinked'); END IF;
        END IF;
    ELSIF TG_TABLE_NAME='user_totp_credentials' THEN
        IF TG_OP='INSERT' THEN
            INSERT INTO security_events(user_id,event) VALUES(NEW.user_id,'mfa.enabled');
        ELSE
            INSERT INTO security_events(user_id,event) VALUES(OLD.user_id,'mfa.disabled');
        END IF;
    ELSIF TG_TABLE_NAME='workspaces' THEN
        IF NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id THEN
            INSERT INTO security_events(user_id,event) VALUES(OLD.owner_user_id,'workspace.owner_changed'),(NEW.owner_user_id,'workspace.owner_changed');
        END IF;
    ELSIF TG_TABLE_NAME='workspace_memberships' THEN
        IF TG_OP='INSERT' THEN
            INSERT INTO security_events(user_id,event) VALUES(NEW.user_id,'workspace.membership_added');
        ELSIF TG_OP='DELETE' THEN
            INSERT INTO security_events(user_id,event) VALUES(OLD.user_id,'workspace.membership_removed');
        ELSIF NEW.role IS DISTINCT FROM OLD.role THEN
            INSERT INTO security_events(user_id,event) VALUES(NEW.user_id,'workspace.role_changed');
        END IF;
    END IF;
    RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS iam_users_security_events ON users;
CREATE TRIGGER iam_users_security_events AFTER INSERT OR UPDATE OF password_hash,email OR DELETE ON users FOR EACH ROW EXECUTE FUNCTION record_iam_security_event();
DROP TRIGGER IF EXISTS iam_sessions_security_events ON sessions;
CREATE TRIGGER iam_sessions_security_events AFTER INSERT OR UPDATE OF revoked_at ON sessions FOR EACH ROW EXECUTE FUNCTION record_iam_security_event();
DROP TRIGGER IF EXISTS iam_oauth_security_events ON user_oauth_accounts;
CREATE TRIGGER iam_oauth_security_events AFTER INSERT OR DELETE ON user_oauth_accounts FOR EACH ROW EXECUTE FUNCTION record_iam_security_event();
DROP TRIGGER IF EXISTS iam_mfa_security_events ON user_totp_credentials;
CREATE TRIGGER iam_mfa_security_events AFTER INSERT OR DELETE ON user_totp_credentials FOR EACH ROW EXECUTE FUNCTION record_iam_security_event();
DROP TRIGGER IF EXISTS iam_workspace_security_events ON workspaces;
CREATE TRIGGER iam_workspace_security_events AFTER UPDATE OF owner_user_id ON workspaces FOR EACH ROW EXECUTE FUNCTION record_iam_security_event();
DROP TRIGGER IF EXISTS iam_membership_security_events ON workspace_memberships;
CREATE TRIGGER iam_membership_security_events AFTER INSERT OR UPDATE OF role OR DELETE ON workspace_memberships FOR EACH ROW EXECUTE FUNCTION record_iam_security_event();
