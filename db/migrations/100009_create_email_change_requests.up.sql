CREATE TABLE email_change_requests (
    session_id BIGINT PRIMARY KEY,
    old_email TEXT NOT NULL,
    new_email TEXT NOT NULL,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT statement_timestamp(),
    expires_at TIMESTAMPTZ NOT NULL,
    link_hash BYTEA NOT NULL
);
