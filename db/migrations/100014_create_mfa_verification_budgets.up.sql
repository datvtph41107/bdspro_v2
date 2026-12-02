CREATE TABLE mfa_verification_budgets (
    user_id BIGINT PRIMARY KEY,
    attempts INTEGER NOT NULL,
    window_ends_at TIMESTAMPTZ NOT NULL
);
