CREATE TABLE account_deletion_guards (
    identity_hash BYTEA PRIMARY KEY,
    expires_at TIMESTAMPTZ NOT NULL
);
