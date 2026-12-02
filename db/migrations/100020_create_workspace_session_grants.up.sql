CREATE TABLE workspace_session_grants (
    workspace_id BIGINT NOT NULL,
    session_id BIGINT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    PRIMARY KEY (workspace_id, session_id)
);
