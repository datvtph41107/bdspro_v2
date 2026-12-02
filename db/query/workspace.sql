-- name: CreateWorkspace :one
INSERT INTO workspaces(owner_user_id,kind,name) VALUES (sqlc.arg(user_id)::bigint,sqlc.arg(kind)::text,sqlc.arg(name)::text) RETURNING id;

-- name: ListUserWorkspaces :many
SELECT (jsonb_build_object('id',w.id::text,'name',w.name,'kind',w.kind,'tagline',w.tagline,'logoColor',w.logo_color,'role',CASE WHEN w.owner_user_id=sqlc.arg(user_id)::bigint THEN 'owner' ELSE m.role END) )::jsonb AS data
FROM workspaces w LEFT JOIN workspace_memberships m ON m.workspace_id=w.id AND m.user_id=sqlc.arg(user_id)::bigint
WHERE w.owner_user_id=sqlc.arg(user_id)::bigint OR m.user_id IS NOT NULL ORDER BY w.id;

-- name: LockWorkspace :one
SELECT owner_user_id FROM workspaces WHERE id=sqlc.arg(id)::bigint FOR UPDATE;

-- name: GetWorkspaceRole :one
SELECT (CASE WHEN w.owner_user_id=sqlc.arg(user_id)::bigint THEN 'owner' ELSE COALESCE(m.role,'') END)::text AS role
FROM workspaces w LEFT JOIN workspace_memberships m ON m.workspace_id=w.id AND m.user_id=sqlc.arg(user_id)::bigint WHERE w.id=sqlc.arg(workspace_id)::bigint;

-- name: GetWorkspaceKind :one
SELECT kind FROM workspaces WHERE id=sqlc.arg(id)::bigint;

-- name: GetWorkspaceView :one
SELECT (jsonb_build_object('id',w.id::text,'name',w.name,'kind',w.kind,'tagline',w.tagline,'logoColor',w.logo_color,'ownerID',w.owner_user_id::text) )::jsonb AS data FROM workspaces w WHERE w.id=sqlc.arg(id)::bigint;

-- name: ListWorkspaceMembers :many
SELECT (jsonb_build_object('userID',u.id::text,'username',COALESCE(u.username,''),'displayName',u.display_name,'role',x.role) )::jsonb AS data
FROM (SELECT owner_user_id AS user_id,'owner'::text AS role FROM workspaces WHERE id=sqlc.arg(workspace_id)::bigint UNION ALL
SELECT user_id,role FROM workspace_memberships WHERE workspace_id=sqlc.arg(workspace_id)::bigint) x JOIN users u ON u.id=x.user_id ORDER BY x.role,u.id;

-- name: RenameWorkspace :execrows
UPDATE workspaces SET name=sqlc.arg(name)::text WHERE id=sqlc.arg(id)::bigint;

-- name: PutWorkspaceInvitation :execrows
INSERT INTO workspace_invitations(workspace_id,user_id,role,expires_at)
VALUES(sqlc.arg(workspace_id)::bigint,sqlc.arg(user_id)::bigint,sqlc.arg(role)::text,statement_timestamp()+interval '7 days')
ON CONFLICT(workspace_id,user_id) DO UPDATE SET role=EXCLUDED.role,expires_at=EXCLUDED.expires_at;

-- name: ListWorkspaceInvitations :many
SELECT (jsonb_build_object('id',i.id::text,'username',COALESCE(u.username,''),'displayName',u.display_name,'role',i.role,'expiresAt',i.expires_at) )::jsonb AS data
FROM workspace_invitations i JOIN users u ON u.id=i.user_id WHERE i.workspace_id=sqlc.arg(workspace_id)::bigint AND i.expires_at>statement_timestamp() ORDER BY i.id;

-- name: ListMyInvitations :many
SELECT (jsonb_build_object('id',i.id::text,'workspaceID',w.id::text,'name',w.name,'role',i.role,'expiresAt',i.expires_at) )::jsonb AS data
FROM workspace_invitations i JOIN workspaces w ON w.id=i.workspace_id WHERE i.user_id=sqlc.arg(user_id)::bigint AND i.expires_at>statement_timestamp() ORDER BY i.id;

-- name: GetInvitationWorkspace :one
SELECT workspace_id FROM workspace_invitations WHERE id=sqlc.arg(id)::bigint AND user_id=sqlc.arg(user_id)::bigint AND expires_at>statement_timestamp();

-- name: AcceptWorkspaceInvitation :execrows
INSERT INTO workspace_memberships(workspace_id,user_id,role)
SELECT i.workspace_id,i.user_id,i.role FROM workspace_invitations i JOIN workspaces w ON w.id=i.workspace_id
WHERE i.id=sqlc.arg(id)::bigint AND i.workspace_id=sqlc.arg(workspace_id)::bigint AND i.user_id=sqlc.arg(user_id)::bigint AND i.expires_at>statement_timestamp() AND w.kind='team' AND w.owner_user_id<>sqlc.arg(user_id)::bigint
ON CONFLICT(workspace_id,user_id) DO NOTHING;

-- name: RemoveMyInvitation :execrows
DELETE FROM workspace_invitations WHERE id=sqlc.arg(id)::bigint AND user_id=sqlc.arg(user_id)::bigint;

-- name: RevokeWorkspaceInvitation :execrows
DELETE FROM workspace_invitations WHERE id=sqlc.arg(id)::bigint AND workspace_id=sqlc.arg(workspace_id)::bigint;

-- name: ChangeWorkspaceMemberRole :execrows
UPDATE workspace_memberships SET role=sqlc.arg(role)::text WHERE workspace_id=sqlc.arg(workspace_id)::bigint AND user_id=sqlc.arg(user_id)::bigint;

-- name: RemoveWorkspaceMember :execrows
DELETE FROM workspace_memberships WHERE workspace_id=sqlc.arg(workspace_id)::bigint AND user_id=sqlc.arg(user_id)::bigint;

-- name: AddWorkspaceMember :execrows
INSERT INTO workspace_memberships(workspace_id,user_id,role) VALUES(sqlc.arg(workspace_id)::bigint,sqlc.arg(user_id)::bigint,sqlc.arg(role)::text);

-- name: TransferWorkspaceOwner :execrows
UPDATE workspaces SET owner_user_id=sqlc.arg(target_id)::bigint WHERE id=sqlc.arg(id)::bigint AND kind='team';

-- name: CountWorkspaceMembers :one
SELECT count(*) FROM workspace_memberships WHERE workspace_id=sqlc.arg(workspace_id)::bigint;

-- name: DeleteWorkspace :execrows
DELETE FROM workspaces WHERE id=sqlc.arg(id)::bigint;

-- name: CountTeamResponsibilities :one
SELECT count(*) FROM workspaces w WHERE w.kind='team' AND (w.owner_user_id=sqlc.arg(user_id)::bigint OR EXISTS(SELECT 1 FROM workspace_memberships m WHERE m.workspace_id=w.id AND m.user_id=sqlc.arg(user_id)::bigint));


-- name: UpdateTeamProfile :execrows
UPDATE workspaces SET name=sqlc.arg(name)::text, tagline=sqlc.arg(tagline)::text, logo_color=sqlc.arg(logo_color)::text WHERE id=sqlc.arg(id)::bigint AND kind='team';

-- name: DeleteConfirmedEmptyTeam :execrows
DELETE FROM workspaces w WHERE w.id=sqlc.arg(id)::bigint AND w.kind='team' AND w.name=sqlc.arg(name)::text AND w.owner_user_id=sqlc.arg(owner_user_id)::bigint
AND NOT EXISTS (SELECT 1 FROM workspace_memberships m WHERE m.workspace_id=w.id);
