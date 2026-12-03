CREATE TABLE email_verifications (
    email TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    browser_hash BYTEA NOT NULL,
    code_mac BYTEA NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    sent_at TIMESTAMPTZ NOT NULL,
    link_hash BYTEA,
    verified_user_id BIGINT,
    username TEXT
);
