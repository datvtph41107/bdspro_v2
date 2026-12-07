-- Browser context is a server-side binding, not an authentication credential.
-- One row per established context; session identity is never selected by a tab.
CREATE TABLE browser_contexts (
    context_hash BYTEA PRIMARY KEY,
    session_id BIGINT NOT NULL UNIQUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT statement_timestamp()
);
