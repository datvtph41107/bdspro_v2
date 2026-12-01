BEGIN;
-- Restore the historical empty table only. No old proof is recoverable.
CREATE TABLE password_resets (
    user_id BIGINT NOT NULL,
    browser_hash BYTEA NOT NULL,
    code_mac BYTEA NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    sent_at TIMESTAMPTZ NOT NULL,
    reset_hash BYTEA
);
COMMIT;
