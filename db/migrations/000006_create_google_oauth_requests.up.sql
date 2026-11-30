CREATE TABLE google_oauth_requests (
    state_hash BYTEA NOT NULL,
    browser_hash BYTEA NOT NULL,
    code_verifier TEXT NOT NULL,
    intent TEXT NOT NULL,
    session_hash BYTEA,
    expires_at TIMESTAMPTZ NOT NULL
);
