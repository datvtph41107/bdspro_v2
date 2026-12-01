BEGIN;
CREATE TABLE workspaces (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    owner_user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    kind TEXT NOT NULL CHECK (kind IN ('personal','team')),
    name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT statement_timestamp()
);
CREATE UNIQUE INDEX workspaces_one_personal_idx ON workspaces(owner_user_id) WHERE kind='personal';
CREATE INDEX workspaces_owner_idx ON workspaces(owner_user_id);
CREATE TABLE workspace_memberships (
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    role TEXT NOT NULL CHECK (role IN ('editor','viewer')),
    PRIMARY KEY (workspace_id,user_id)
);
CREATE INDEX workspace_memberships_user_idx ON workspace_memberships(user_id);
CREATE TABLE workspace_invitations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    workspace_id BIGINT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('editor','viewer')),
    expires_at TIMESTAMPTZ NOT NULL,
    UNIQUE(workspace_id,user_id)
);
CREATE INDEX workspace_invitations_user_idx ON workspace_invitations(user_id);
CREATE INDEX workspace_invitations_expiry_idx ON workspace_invitations(expires_at);
COMMIT;
