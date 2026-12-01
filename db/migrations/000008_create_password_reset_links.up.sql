CREATE TABLE password_reset_links (
    user_id BIGINT PRIMARY KEY,
    token_hash BYTEA NOT NULL,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
);
