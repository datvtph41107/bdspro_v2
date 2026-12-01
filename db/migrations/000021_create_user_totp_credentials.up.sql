BEGIN;
-- Active credential foundation. No runtime activation until every issuance
-- path, recovery and sensitive mutation enforce MFA.
CREATE TABLE user_totp_credentials (
    user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE RESTRICT,
    generation BYTEA NOT NULL UNIQUE CHECK (octet_length(generation) = 16),
    secret_envelope BYTEA NOT NULL CHECK (octet_length(secret_envelope) = 53),
    last_used_step BIGINT NOT NULL CHECK (last_used_step >= 0),
    enabled_at TIMESTAMPTZ NOT NULL DEFAULT statement_timestamp()
);
COMMIT;
