CREATE TABLE google_oauth_requests (
    state_hash BYTEA PRIMARY KEY,
    browser_hash BYTEA NOT NULL,
    code_verifier TEXT NOT NULL,
    intent TEXT NOT NULL,
    session_hash BYTEA,
    expires_at TIMESTAMPTZ NOT NULL,
    stay_signed_in BOOLEAN NOT NULL DEFAULT FALSE
);
