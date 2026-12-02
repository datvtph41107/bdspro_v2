CREATE TABLE pending_totp_enrollments (
    session_id BIGINT PRIMARY KEY,
    generation BYTEA NOT NULL,
    secret_envelope BYTEA NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL
);
