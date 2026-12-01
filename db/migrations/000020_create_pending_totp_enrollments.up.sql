BEGIN;
-- Pending setup only. No active MFA credential exists at this version.
-- Session is the canonical owner; derive the user from sessions, never from a client ID.
CREATE TABLE pending_totp_enrollments (
    session_id BIGINT PRIMARY KEY REFERENCES sessions(id) ON DELETE CASCADE,
    generation BYTEA NOT NULL UNIQUE CHECK (octet_length(generation) = 16),
    secret_envelope BYTEA NOT NULL CHECK (octet_length(secret_envelope) = 53),
    created_at TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT pending_totp_deadline CHECK (
        expires_at > created_at AND expires_at <= created_at + interval '5 minutes'
    )
);
COMMIT;
