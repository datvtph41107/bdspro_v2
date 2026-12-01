BEGIN;
CREATE TABLE workspace_session_grants (
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    session_id BIGINT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    PRIMARY KEY(workspace_id,session_id)
);
CREATE INDEX workspace_session_grants_session_idx ON workspace_session_grants(session_id);
COMMIT;
