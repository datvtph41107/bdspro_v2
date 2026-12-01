CREATE TABLE reauthentication_proofs (
    session_id BIGINT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL CHECK (purpose = 'change_password'),
    token_hash BYTEA NOT NULL UNIQUE CHECK (octet_length(token_hash) = 32),
    expires_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (session_id, purpose)
);
