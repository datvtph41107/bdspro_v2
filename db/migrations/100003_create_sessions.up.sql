CREATE TABLE sessions (
    user_id BIGINT NOT NULL,
    token_hash BYTEA NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    auth_method TEXT NOT NULL DEFAULT 'legacy',
    user_agent TEXT NOT NULL DEFAULT '',
    authenticated_at TIMESTAMPTZ NOT NULL,
    last_seen_at TIMESTAMPTZ NOT NULL,
    idle_expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    revoke_reason TEXT NOT NULL DEFAULT '',
    session_mode TEXT NOT NULL DEFAULT 'legacy',
    second_factor TEXT NOT NULL DEFAULT 'unknown',
    idle_timeout_seconds INTEGER NOT NULL DEFAULT 86400
);
