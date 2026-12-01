CREATE TABLE account_deletion_guards (
    identity_hash BYTEA PRIMARY KEY CHECK (octet_length(identity_hash)=32),
    expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX account_deletion_guards_expiry_idx ON account_deletion_guards(expires_at);
