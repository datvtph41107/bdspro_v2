CREATE TABLE mfa_login_proofs (
    token_hash BYTEA PRIMARY KEY,
    generation BYTEA NOT NULL,
    browser_hash BYTEA NOT NULL,
    primary_method TEXT NOT NULL,
    google_subject TEXT NOT NULL DEFAULT '',
    stay_signed_in BOOLEAN NOT NULL,
    transport TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL
);
