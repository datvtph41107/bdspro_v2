CREATE TABLE user_totp_credentials (
    user_id BIGINT PRIMARY KEY,
    generation BYTEA NOT NULL,
    secret_envelope BYTEA NOT NULL,
    last_used_step BIGINT NOT NULL,
    enabled_at TIMESTAMPTZ NOT NULL DEFAULT statement_timestamp()
);
