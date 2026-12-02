CREATE TABLE reauthentication_proofs (
    session_id BIGINT NOT NULL,
    purpose TEXT NOT NULL,
    token_hash BYTEA NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (session_id, purpose)
);
