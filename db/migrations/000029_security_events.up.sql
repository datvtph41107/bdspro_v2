BEGIN;
-- Minimal security history, not a general application-data audit archive.
-- Retain only canonical numeric actor/subject and a fixed event name.
-- No email, password hash, token, secret, raw request or arbitrary JSON.
CREATE TABLE security_events (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL,
    event TEXT NOT NULL CHECK (event IN (
      'account.created','account.deleted','authentication.succeeded',
      'session.revoked','password.changed','email.changed',
      'google.linked','google.unlinked','mfa.enabled','mfa.disabled',
      'mfa.recovery_regenerated','workspace.owner_changed',
      'workspace.membership_added','workspace.membership_removed',
      'workspace.role_changed'
    )),
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT statement_timestamp()
);
CREATE INDEX security_events_user_time_idx ON security_events(user_id,occurred_at DESC,id DESC);
CREATE INDEX security_events_retention_idx ON security_events(occurred_at);

CREATE FUNCTION record_iam_security_event() RETURNS trigger LANGUAGE plpgsql AS $$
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
CREATE TRIGGER iam_users_security_events AFTER INSERT OR UPDATE OF password_hash,email OR DELETE ON users FOR EACH ROW EXECUTE FUNCTION record_iam_security_event();
CREATE TRIGGER iam_sessions_security_events AFTER INSERT OR UPDATE OF revoked_at ON sessions FOR EACH ROW EXECUTE FUNCTION record_iam_security_event();
CREATE TRIGGER iam_oauth_security_events AFTER INSERT OR DELETE ON user_oauth_accounts FOR EACH ROW EXECUTE FUNCTION record_iam_security_event();
CREATE TRIGGER iam_mfa_security_events AFTER INSERT OR DELETE ON user_totp_credentials FOR EACH ROW EXECUTE FUNCTION record_iam_security_event();
CREATE TRIGGER iam_workspace_security_events AFTER UPDATE OF owner_user_id ON workspaces FOR EACH ROW EXECUTE FUNCTION record_iam_security_event();
CREATE TRIGGER iam_membership_security_events AFTER INSERT OR UPDATE OF role OR DELETE ON workspace_memberships FOR EACH ROW EXECUTE FUNCTION record_iam_security_event();
COMMIT;
