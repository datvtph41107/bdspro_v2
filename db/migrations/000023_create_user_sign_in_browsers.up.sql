CREATE TABLE user_sign_in_browsers (
    user_id BIGINT NOT NULL,
    browser_hash BYTEA NOT NULL,
    last_seen_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (user_id, browser_hash)
);
