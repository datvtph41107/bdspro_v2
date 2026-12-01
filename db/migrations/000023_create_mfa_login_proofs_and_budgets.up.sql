BEGIN;
-- An intermediate proof is not an authenticated session. Only a successful
-- primary-authentication transaction may issue it. Credential generation
-- identifies its owner; browser hash is a separate possession capability.
CREATE TABLE mfa_login_proofs (
    token_hash BYTEA PRIMARY KEY CHECK (octet_length(token_hash) = 32),
    generation BYTEA NOT NULL REFERENCES user_totp_credentials(generation) ON DELETE CASCADE,
    browser_hash BYTEA NOT NULL CHECK (octet_length(browser_hash) = 32),
    primary_method TEXT NOT NULL CHECK (primary_method IN ('password','google','google_association')),
    google_subject TEXT NOT NULL DEFAULT '',
    stay_signed_in BOOLEAN NOT NULL,
    transport TEXT NOT NULL CHECK (transport IN ('cookie','bearer')),
    created_at TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    UNIQUE (generation, browser_hash),
    CHECK (token_hash <> browser_hash),
    CHECK (expires_at > created_at AND expires_at <= created_at + interval '5 minutes'),
    CHECK ((primary_method = 'password' AND google_subject = '') OR
        (primary_method IN ('google','google_association') AND char_length(google_subject) BETWEEN 1 AND 255))
);
CREATE INDEX mfa_login_proofs_expiry_idx ON mfa_login_proofs(expires_at);

-- All factor attempts share this account budget. Proof issuance and successful
-- verification do not reset it. Deliberate credential removal clears it.
CREATE TABLE mfa_verification_budgets (
    user_id BIGINT PRIMARY KEY REFERENCES user_totp_credentials(user_id) ON DELETE CASCADE,
    attempts INTEGER NOT NULL CHECK (attempts BETWEEN 1 AND 5),
    window_ends_at TIMESTAMPTZ NOT NULL
);
COMMIT;
