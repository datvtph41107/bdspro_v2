BEGIN;
CREATE TABLE auth_rate_limits (
    bucket_hash BYTEA PRIMARY KEY CHECK (octet_length(bucket_hash)=32),
    attempts INTEGER NOT NULL CHECK (attempts>0),
    window_ends_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX auth_rate_limits_expiry_idx ON auth_rate_limits(window_ends_at);
CREATE INDEX email_verifications_expiry_idx ON email_verifications(expires_at);
CREATE INDEX google_oauth_requests_expiry_idx ON google_oauth_requests(expires_at);
CREATE INDEX password_reset_links_expiry_idx ON password_reset_links(expires_at);
CREATE INDEX reauthentication_proofs_expiry_idx ON reauthentication_proofs(expires_at);
CREATE INDEX email_change_requests_expiry_idx ON email_change_requests(expires_at);
CREATE INDEX pending_totp_enrollments_expiry_idx ON pending_totp_enrollments(expires_at);
CREATE INDEX sessions_retention_expiry_idx ON sessions(expires_at);
CREATE INDEX sessions_retention_revoked_idx ON sessions(revoked_at) WHERE revoked_at IS NOT NULL;
COMMIT;
