-- name: CreateWorkspace :one
-- Caller holds the owner identity lock.
INSERT INTO workspaces (owner_user_id, kind, name)
SELECT sqlc.arg(user_id)::bigint, sqlc.arg(kind)::text, sqlc.arg(name)::text
WHERE sqlc.arg(kind)::text <> 'personal'
   OR NOT EXISTS (
       SELECT 1 FROM workspaces
       WHERE owner_user_id = sqlc.arg(user_id)::bigint AND kind = 'personal'
   )
RETURNING id;

-- name: ListUserWorkspaces :many
-- Ownership and team membership are disjoint access paths.
SELECT jsonb_build_object(
    'id', accessible.id::text, 'name', accessible.name, 'kind', accessible.kind,
    'tagline', accessible.tagline, 'logoColor', accessible.logo_color, 'role', accessible.role
)::jsonb AS data
FROM (
    SELECT w.id, w.name, w.kind, w.tagline, w.logo_color, 'owner'::text AS role
    FROM workspaces w
    WHERE w.owner_user_id = sqlc.arg(user_id)::bigint
      AND w.kind IN ('personal', 'team')
    UNION ALL
    SELECT w.id, w.name, w.kind, w.tagline, w.logo_color, m.role
    FROM workspace_memberships m
    JOIN workspaces w ON w.id = m.workspace_id
    WHERE m.user_id = sqlc.arg(user_id)::bigint
      AND w.owner_user_id <> sqlc.arg(user_id)::bigint
      AND w.kind = 'team'
      AND m.role IN ('editor', 'viewer')
) accessible
ORDER BY accessible.id;

-- name: LockWorkspace :one
SELECT owner_user_id FROM workspaces WHERE id=sqlc.arg(id)::bigint FOR UPDATE;

-- name: GetWorkspaceRole :one
SELECT (CASE WHEN w.owner_user_id=sqlc.arg(user_id)::bigint THEN 'owner' WHEN w.kind = 'team' AND m.role IN ('editor', 'viewer') THEN m.role ELSE '' END)::text AS role
FROM workspaces w LEFT JOIN workspace_memberships m ON m.workspace_id=w.id AND m.user_id=sqlc.arg(user_id)::bigint WHERE w.id=sqlc.arg(workspace_id)::bigint;

-- name: GetWorkspaceKind :one
SELECT kind FROM workspaces WHERE id=sqlc.arg(id)::bigint;

-- name: GetWorkspaceView :one
SELECT (jsonb_build_object('id',w.id::text,'name',w.name,'kind',w.kind,'tagline',w.tagline,'logoColor',w.logo_color,'ownerID',w.owner_user_id::text) )::jsonb AS data FROM workspaces w WHERE w.id=sqlc.arg(id)::bigint;

-- name: ListWorkspaceMembers :many
SELECT (jsonb_build_object('userID',u.id::text,'username',COALESCE(u.username,''),'displayName',u.display_name,'role',x.role) )::jsonb AS data
FROM (
    SELECT owner_user_id AS user_id, 'owner'::text AS role
    FROM workspaces WHERE id = sqlc.arg(workspace_id)::bigint
    UNION ALL
    SELECT m.user_id, m.role
    FROM workspace_memberships m JOIN workspaces w ON w.id = m.workspace_id
    WHERE m.workspace_id = sqlc.arg(workspace_id)::bigint
      AND w.kind = 'team'
      AND m.user_id <> w.owner_user_id
      AND m.role IN ('editor', 'viewer')
) x JOIN users u ON u.id = x.user_id
ORDER BY x.role, u.id;

-- name: RenameWorkspace :execrows
UPDATE workspaces SET name=sqlc.arg(name)::text WHERE id=sqlc.arg(id)::bigint;

-- name: PutWorkspaceInvitation :one
-- Caller holds the workspace row lock. Lock the invitee against account deletion.
WITH invitee AS (
    SELECT u.id FROM users u
    JOIN workspaces w ON w.id = sqlc.arg(workspace_id)::bigint
    WHERE u.id = sqlc.arg(user_id)::bigint AND u.email_verified_at IS NOT NULL
      AND w.kind = 'team' AND w.owner_user_id <> u.id
      AND sqlc.arg(role)::text IN ('editor', 'viewer')
      AND NOT EXISTS (SELECT 1 FROM workspace_memberships m WHERE m.workspace_id = w.id AND m.user_id = u.id)
    FOR UPDATE OF u
), updated AS (
    UPDATE workspace_invitations SET role = sqlc.arg(role)::text,
        expires_at = statement_timestamp() + interval '7 days'
    WHERE workspace_id = sqlc.arg(workspace_id)::bigint
      AND user_id IN (SELECT id FROM invitee)
    RETURNING id
), created AS (
    INSERT INTO workspace_invitations (workspace_id, user_id, role, expires_at)
    SELECT sqlc.arg(workspace_id)::bigint, invitee.id, sqlc.arg(role)::text,
        statement_timestamp() + interval '7 days'
    FROM invitee WHERE NOT EXISTS (SELECT 1 FROM updated)
    RETURNING id
)
SELECT count(*)::bigint AS affected FROM (
    SELECT id FROM updated UNION ALL SELECT id FROM created
) rows_changed;

-- name: ListWorkspaceInvitations :many
SELECT (jsonb_build_object('id',i.id::text,'username',COALESCE(u.username,''),'displayName',u.display_name,'role',i.role,'expiresAt',i.expires_at) )::jsonb AS data
FROM workspace_invitations i JOIN users u ON u.id=i.user_id JOIN workspaces w ON w.id=i.workspace_id
WHERE i.workspace_id=sqlc.arg(workspace_id)::bigint AND i.expires_at > statement_timestamp()
  AND w.kind = 'team' AND w.owner_user_id <> i.user_id
  AND i.role IN ('editor', 'viewer') AND u.email_verified_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM workspace_memberships m WHERE m.workspace_id = w.id AND m.user_id = i.user_id)
ORDER BY i.id;

-- name: ListMyInvitations :many
SELECT (jsonb_build_object('id',i.id::text,'workspaceID',w.id::text,'name',w.name,'role',i.role,'expiresAt',i.expires_at) )::jsonb AS data
FROM workspace_invitations i JOIN workspaces w ON w.id=i.workspace_id JOIN users u ON u.id=i.user_id
WHERE i.user_id=sqlc.arg(user_id)::bigint AND i.expires_at > statement_timestamp()
  AND w.kind = 'team' AND w.owner_user_id <> i.user_id
  AND i.role IN ('editor', 'viewer') AND u.email_verified_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM workspace_memberships m WHERE m.workspace_id = w.id AND m.user_id = i.user_id)
ORDER BY i.id;

-- name: GetInvitationWorkspace :one
SELECT i.workspace_id FROM workspace_invitations i JOIN workspaces w ON w.id=i.workspace_id JOIN users u ON u.id=i.user_id
WHERE i.id=sqlc.arg(id)::bigint AND i.user_id=sqlc.arg(user_id)::bigint AND i.expires_at > statement_timestamp()
  AND w.kind = 'team' AND w.owner_user_id <> i.user_id
  AND i.role IN ('editor', 'viewer') AND u.email_verified_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM workspace_memberships m WHERE m.workspace_id = w.id AND m.user_id = i.user_id);

-- name: AcceptWorkspaceInvitation :execrows
WITH changed AS (
    INSERT INTO workspace_memberships(workspace_id,user_id,role)
SELECT i.workspace_id,i.user_id,i.role FROM workspace_invitations i JOIN workspaces w ON w.id=i.workspace_id
WHERE i.id=sqlc.arg(id)::bigint AND i.workspace_id=sqlc.arg(workspace_id)::bigint AND i.user_id=sqlc.arg(user_id)::bigint AND i.expires_at>statement_timestamp() AND w.kind='team' AND w.owner_user_id<>sqlc.arg(user_id)::bigint
AND i.role IN ('editor', 'viewer')
ON CONFLICT(workspace_id,user_id) DO NOTHING
    RETURNING user_id
)
INSERT INTO security_events (user_id, event)
SELECT user_id, 'workspace.membership_added' FROM changed;

-- name: RemoveMyInvitation :execrows
DELETE FROM workspace_invitations WHERE id=sqlc.arg(id)::bigint AND user_id=sqlc.arg(user_id)::bigint
AND expires_at > statement_timestamp();

-- name: RevokeWorkspaceInvitation :execrows
DELETE FROM workspace_invitations WHERE id=sqlc.arg(id)::bigint AND workspace_id=sqlc.arg(workspace_id)::bigint;

-- name: ChangeWorkspaceMemberRole :execrows
WITH prior AS (
    SELECT workspace_id, user_id, role FROM workspace_memberships
    WHERE workspace_id = sqlc.arg(workspace_id)::bigint AND user_id = sqlc.arg(user_id)::bigint
    FOR UPDATE
), recorded AS (
    INSERT INTO security_events (user_id, event)
    SELECT user_id, 'workspace.role_changed' FROM prior
    WHERE role IS DISTINCT FROM sqlc.arg(role)::text
)
UPDATE workspace_memberships m SET role = sqlc.arg(role)::text
FROM prior p WHERE m.workspace_id = p.workspace_id AND m.user_id = p.user_id;

-- name: RemoveWorkspaceMember :execrows
WITH changed AS (
    DELETE FROM workspace_memberships WHERE workspace_id=sqlc.arg(workspace_id)::bigint AND user_id=sqlc.arg(user_id)::bigint
    RETURNING user_id
)
INSERT INTO security_events (user_id, event)
SELECT user_id, 'workspace.membership_removed' FROM changed;

-- name: AddWorkspaceMember :execrows
WITH changed AS (
    INSERT INTO workspace_memberships(workspace_id,user_id,role) VALUES(sqlc.arg(workspace_id)::bigint,sqlc.arg(user_id)::bigint,sqlc.arg(role)::text)
    RETURNING user_id
)
INSERT INTO security_events (user_id, event)
SELECT user_id, 'workspace.membership_added' FROM changed;

-- name: TransferWorkspaceOwner :execrows
WITH prior AS (
    SELECT id, owner_user_id FROM workspaces
    WHERE id = sqlc.arg(id)::bigint AND kind = 'team' FOR UPDATE
), recorded AS (
    INSERT INTO security_events (user_id, event)
    SELECT owner_user_id, 'workspace.owner_changed' FROM prior
    WHERE owner_user_id <> sqlc.arg(target_id)::bigint
    UNION ALL
    SELECT sqlc.arg(target_id)::bigint, 'workspace.owner_changed' FROM prior
    WHERE owner_user_id <> sqlc.arg(target_id)::bigint
)
UPDATE workspaces w SET owner_user_id = sqlc.arg(target_id)::bigint
FROM prior p WHERE w.id = p.id;

-- name: CountWorkspaceMembers :one
SELECT count(*) FROM workspace_memberships WHERE workspace_id=sqlc.arg(workspace_id)::bigint;

-- name: DeleteWorkspace :one
WITH deleted AS (
    DELETE FROM workspaces WHERE id=sqlc.arg(id)::bigint
    RETURNING id
), members AS (
    DELETE FROM workspace_memberships WHERE workspace_id IN (SELECT id FROM deleted)
    RETURNING user_id
), recorded AS (
    INSERT INTO security_events (user_id, event)
    SELECT user_id, 'workspace.membership_removed' FROM members
), invitations AS (
    DELETE FROM workspace_invitations WHERE workspace_id IN (SELECT id FROM deleted)
), grants AS (
    DELETE FROM workspace_session_grants WHERE workspace_id IN (SELECT id FROM deleted)
)
SELECT count(*)::bigint AS affected FROM deleted;

-- name: CountTeamResponsibilities :one
SELECT count(*) FROM workspaces w WHERE w.kind='team' AND (w.owner_user_id=sqlc.arg(user_id)::bigint OR EXISTS(SELECT 1 FROM workspace_memberships m WHERE m.workspace_id=w.id AND m.user_id=sqlc.arg(user_id)::bigint));


-- name: UpdateTeamProfile :execrows
UPDATE workspaces SET name=sqlc.arg(name)::text, tagline=sqlc.arg(tagline)::text, logo_color=sqlc.arg(logo_color)::text WHERE id=sqlc.arg(id)::bigint AND kind='team';

-- name: DeleteConfirmedEmptyTeam :one
WITH deleted AS (
    DELETE FROM workspaces w WHERE w.id=sqlc.arg(id)::bigint AND w.kind='team' AND w.name=sqlc.arg(name)::text AND w.owner_user_id=sqlc.arg(owner_user_id)::bigint
AND NOT EXISTS (SELECT 1 FROM workspace_memberships m WHERE m.workspace_id=w.id)
    RETURNING id
), members AS (
    DELETE FROM workspace_memberships WHERE workspace_id IN (SELECT id FROM deleted)
    RETURNING user_id
), recorded AS (
    INSERT INTO security_events (user_id, event)
    SELECT user_id, 'workspace.membership_removed' FROM members
), invitations AS (
    DELETE FROM workspace_invitations WHERE workspace_id IN (SELECT id FROM deleted)
), grants AS (
    DELETE FROM workspace_session_grants WHERE workspace_id IN (SELECT id FROM deleted)
)
SELECT count(*)::bigint AS affected FROM deleted;
