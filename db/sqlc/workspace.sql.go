// Provisional binding; regenerate from db/query/workspace.sql using make sqlc.
package db

import "context"

const createWorkspace = `-- name: CreateWorkspace :one
INSERT INTO workspaces(owner_user_id,kind,name) VALUES ($1::bigint,$2::text,$3::text) RETURNING id
`

type CreateWorkspaceParams struct {
	UserID int64
	Kind string
	Name string
}

func (q *Queries) CreateWorkspace(ctx context.Context, arg CreateWorkspaceParams) (int64,error) {
	var result int64
	err:=q.db.QueryRow(ctx,createWorkspace,arg.UserID, arg.Kind, arg.Name).Scan(&result)
	return result,err
}

const listUserWorkspaces = `-- name: ListUserWorkspaces :many
SELECT (jsonb_build_object('id',w.id::text,'name',w.name,'kind',w.kind,'tagline',w.tagline,'logoColor',w.logo_color,'role',CASE WHEN w.owner_user_id=$1::bigint THEN 'owner' ELSE m.role END) )::jsonb AS data
FROM workspaces w LEFT JOIN workspace_memberships m ON m.workspace_id=w.id AND m.user_id=$1::bigint
WHERE w.owner_user_id=$1::bigint OR m.user_id IS NOT NULL ORDER BY w.id
`

func (q *Queries) ListUserWorkspaces(ctx context.Context, userId int64) ([][]byte,error) {
	rows,err:=q.db.Query(ctx,listUserWorkspaces,userId)
	if err!=nil {return nil,err};defer rows.Close()
	var items [][]byte
	for rows.Next(){var item []byte;if err:=rows.Scan(&item);err!=nil{return nil,err};items=append(items,item)}
	return items,rows.Err()
}

const lockWorkspace = `-- name: LockWorkspace :one
SELECT owner_user_id FROM workspaces WHERE id=$1::bigint FOR UPDATE
`

func (q *Queries) LockWorkspace(ctx context.Context, id int64) (int64,error) {
	var result int64
	err:=q.db.QueryRow(ctx,lockWorkspace,id).Scan(&result)
	return result,err
}

const getWorkspaceRole = `-- name: GetWorkspaceRole :one
SELECT (CASE WHEN w.owner_user_id=$1::bigint THEN 'owner' ELSE COALESCE(m.role,'') END)::text AS role
FROM workspaces w LEFT JOIN workspace_memberships m ON m.workspace_id=w.id AND m.user_id=$1::bigint WHERE w.id=$2::bigint
`

type GetWorkspaceRoleParams struct {
	UserID int64
	WorkspaceID int64
}

func (q *Queries) GetWorkspaceRole(ctx context.Context, arg GetWorkspaceRoleParams) (string,error) {
	var result string
	err:=q.db.QueryRow(ctx,getWorkspaceRole,arg.UserID, arg.WorkspaceID).Scan(&result)
	return result,err
}

const getWorkspaceKind = `-- name: GetWorkspaceKind :one
SELECT kind FROM workspaces WHERE id=$1::bigint
`

func (q *Queries) GetWorkspaceKind(ctx context.Context, id int64) (string,error) {
	var result string
	err:=q.db.QueryRow(ctx,getWorkspaceKind,id).Scan(&result)
	return result,err
}

const getWorkspaceView = `-- name: GetWorkspaceView :one
SELECT (jsonb_build_object('id',w.id::text,'name',w.name,'kind',w.kind,'tagline',w.tagline,'logoColor',w.logo_color,'ownerID',w.owner_user_id::text) )::jsonb AS data FROM workspaces w WHERE w.id=$1::bigint
`

func (q *Queries) GetWorkspaceView(ctx context.Context, id int64) ([]byte,error) {
	var result []byte
	err:=q.db.QueryRow(ctx,getWorkspaceView,id).Scan(&result)
	return result,err
}

const listWorkspaceMembers = `-- name: ListWorkspaceMembers :many
SELECT (jsonb_build_object('userID',u.id::text,'username',COALESCE(u.username,''),'displayName',u.display_name,'role',x.role) )::jsonb AS data
FROM (SELECT owner_user_id AS user_id,'owner'::text AS role FROM workspaces WHERE id=$1::bigint UNION ALL
SELECT user_id,role FROM workspace_memberships WHERE workspace_id=$1::bigint) x JOIN users u ON u.id=x.user_id ORDER BY x.role,u.id
`

func (q *Queries) ListWorkspaceMembers(ctx context.Context, workspaceId int64) ([][]byte,error) {
	rows,err:=q.db.Query(ctx,listWorkspaceMembers,workspaceId)
	if err!=nil {return nil,err};defer rows.Close()
	var items [][]byte
	for rows.Next(){var item []byte;if err:=rows.Scan(&item);err!=nil{return nil,err};items=append(items,item)}
	return items,rows.Err()
}

const renameWorkspace = `-- name: RenameWorkspace :execrows
UPDATE workspaces SET name=$1::text WHERE id=$2::bigint
`

type RenameWorkspaceParams struct {
	Name string
	ID int64
}

func (q *Queries) RenameWorkspace(ctx context.Context, arg RenameWorkspaceParams) (int64,error) {
	tag,err:=q.db.Exec(ctx,renameWorkspace,arg.Name, arg.ID)
	return tag.RowsAffected(),err
}

const putWorkspaceInvitation = `-- name: PutWorkspaceInvitation :execrows
INSERT INTO workspace_invitations(workspace_id,user_id,role,expires_at)
VALUES($1::bigint,$2::bigint,$3::text,statement_timestamp()+interval '7 days')
ON CONFLICT(workspace_id,user_id) DO UPDATE SET role=EXCLUDED.role,expires_at=EXCLUDED.expires_at
`

type PutWorkspaceInvitationParams struct {
	WorkspaceID int64
	UserID int64
	Role string
}

func (q *Queries) PutWorkspaceInvitation(ctx context.Context, arg PutWorkspaceInvitationParams) (int64,error) {
	tag,err:=q.db.Exec(ctx,putWorkspaceInvitation,arg.WorkspaceID, arg.UserID, arg.Role)
	return tag.RowsAffected(),err
}

const listWorkspaceInvitations = `-- name: ListWorkspaceInvitations :many
SELECT (jsonb_build_object('id',i.id::text,'username',COALESCE(u.username,''),'displayName',u.display_name,'role',i.role,'expiresAt',i.expires_at) )::jsonb AS data
FROM workspace_invitations i JOIN users u ON u.id=i.user_id WHERE i.workspace_id=$1::bigint AND i.expires_at>statement_timestamp() ORDER BY i.id
`

func (q *Queries) ListWorkspaceInvitations(ctx context.Context, workspaceId int64) ([][]byte,error) {
	rows,err:=q.db.Query(ctx,listWorkspaceInvitations,workspaceId)
	if err!=nil {return nil,err};defer rows.Close()
	var items [][]byte
	for rows.Next(){var item []byte;if err:=rows.Scan(&item);err!=nil{return nil,err};items=append(items,item)}
	return items,rows.Err()
}

const listMyInvitations = `-- name: ListMyInvitations :many
SELECT (jsonb_build_object('id',i.id::text,'workspaceID',w.id::text,'name',w.name,'role',i.role,'expiresAt',i.expires_at) )::jsonb AS data
FROM workspace_invitations i JOIN workspaces w ON w.id=i.workspace_id WHERE i.user_id=$1::bigint AND i.expires_at>statement_timestamp() ORDER BY i.id
`

func (q *Queries) ListMyInvitations(ctx context.Context, userId int64) ([][]byte,error) {
	rows,err:=q.db.Query(ctx,listMyInvitations,userId)
	if err!=nil {return nil,err};defer rows.Close()
	var items [][]byte
	for rows.Next(){var item []byte;if err:=rows.Scan(&item);err!=nil{return nil,err};items=append(items,item)}
	return items,rows.Err()
}

const getInvitationWorkspace = `-- name: GetInvitationWorkspace :one
SELECT workspace_id FROM workspace_invitations WHERE id=$1::bigint AND user_id=$2::bigint AND expires_at>statement_timestamp()
`

type GetInvitationWorkspaceParams struct {
	ID int64
	UserID int64
}

func (q *Queries) GetInvitationWorkspace(ctx context.Context, arg GetInvitationWorkspaceParams) (int64,error) {
	var result int64
	err:=q.db.QueryRow(ctx,getInvitationWorkspace,arg.ID, arg.UserID).Scan(&result)
	return result,err
}

const acceptWorkspaceInvitation = `-- name: AcceptWorkspaceInvitation :execrows
INSERT INTO workspace_memberships(workspace_id,user_id,role)
SELECT i.workspace_id,i.user_id,i.role FROM workspace_invitations i JOIN workspaces w ON w.id=i.workspace_id
WHERE i.id=$1::bigint AND i.workspace_id=$2::bigint AND i.user_id=$3::bigint AND i.expires_at>statement_timestamp() AND w.kind='team' AND w.owner_user_id<>$3::bigint
ON CONFLICT(workspace_id,user_id) DO NOTHING
`

type AcceptWorkspaceInvitationParams struct {
	ID int64
	WorkspaceID int64
	UserID int64
}

func (q *Queries) AcceptWorkspaceInvitation(ctx context.Context, arg AcceptWorkspaceInvitationParams) (int64,error) {
	tag,err:=q.db.Exec(ctx,acceptWorkspaceInvitation,arg.ID, arg.WorkspaceID, arg.UserID)
	return tag.RowsAffected(),err
}

const removeMyInvitation = `-- name: RemoveMyInvitation :execrows
DELETE FROM workspace_invitations WHERE id=$1::bigint AND user_id=$2::bigint
`

type RemoveMyInvitationParams struct {
	ID int64
	UserID int64
}

func (q *Queries) RemoveMyInvitation(ctx context.Context, arg RemoveMyInvitationParams) (int64,error) {
	tag,err:=q.db.Exec(ctx,removeMyInvitation,arg.ID, arg.UserID)
	return tag.RowsAffected(),err
}

const revokeWorkspaceInvitation = `-- name: RevokeWorkspaceInvitation :execrows
DELETE FROM workspace_invitations WHERE id=$1::bigint AND workspace_id=$2::bigint
`

type RevokeWorkspaceInvitationParams struct {
	ID int64
	WorkspaceID int64
}

func (q *Queries) RevokeWorkspaceInvitation(ctx context.Context, arg RevokeWorkspaceInvitationParams) (int64,error) {
	tag,err:=q.db.Exec(ctx,revokeWorkspaceInvitation,arg.ID, arg.WorkspaceID)
	return tag.RowsAffected(),err
}

const changeWorkspaceMemberRole = `-- name: ChangeWorkspaceMemberRole :execrows
UPDATE workspace_memberships SET role=$1::text WHERE workspace_id=$2::bigint AND user_id=$3::bigint
`

type ChangeWorkspaceMemberRoleParams struct {
	Role string
	WorkspaceID int64
	UserID int64
}

func (q *Queries) ChangeWorkspaceMemberRole(ctx context.Context, arg ChangeWorkspaceMemberRoleParams) (int64,error) {
	tag,err:=q.db.Exec(ctx,changeWorkspaceMemberRole,arg.Role, arg.WorkspaceID, arg.UserID)
	return tag.RowsAffected(),err
}

const removeWorkspaceMember = `-- name: RemoveWorkspaceMember :execrows
DELETE FROM workspace_memberships WHERE workspace_id=$1::bigint AND user_id=$2::bigint
`

type RemoveWorkspaceMemberParams struct {
	WorkspaceID int64
	UserID int64
}

func (q *Queries) RemoveWorkspaceMember(ctx context.Context, arg RemoveWorkspaceMemberParams) (int64,error) {
	tag,err:=q.db.Exec(ctx,removeWorkspaceMember,arg.WorkspaceID, arg.UserID)
	return tag.RowsAffected(),err
}

const addWorkspaceMember = `-- name: AddWorkspaceMember :execrows
INSERT INTO workspace_memberships(workspace_id,user_id,role) VALUES($1::bigint,$2::bigint,$3::text)
`

type AddWorkspaceMemberParams struct {
	WorkspaceID int64
	UserID int64
	Role string
}

func (q *Queries) AddWorkspaceMember(ctx context.Context, arg AddWorkspaceMemberParams) (int64,error) {
	tag,err:=q.db.Exec(ctx,addWorkspaceMember,arg.WorkspaceID, arg.UserID, arg.Role)
	return tag.RowsAffected(),err
}

const transferWorkspaceOwner = `-- name: TransferWorkspaceOwner :execrows
UPDATE workspaces SET owner_user_id=$1::bigint WHERE id=$2::bigint AND kind='team'
`

type TransferWorkspaceOwnerParams struct {
	TargetID int64
	ID int64
}

func (q *Queries) TransferWorkspaceOwner(ctx context.Context, arg TransferWorkspaceOwnerParams) (int64,error) {
	tag,err:=q.db.Exec(ctx,transferWorkspaceOwner,arg.TargetID, arg.ID)
	return tag.RowsAffected(),err
}

const countWorkspaceMembers = `-- name: CountWorkspaceMembers :one
SELECT count(*) FROM workspace_memberships WHERE workspace_id=$1::bigint
`

func (q *Queries) CountWorkspaceMembers(ctx context.Context, workspaceId int64) (int64,error) {
	var result int64
	err:=q.db.QueryRow(ctx,countWorkspaceMembers,workspaceId).Scan(&result)
	return result,err
}

const deleteWorkspace = `-- name: DeleteWorkspace :execrows
DELETE FROM workspaces WHERE id=$1::bigint
`

func (q *Queries) DeleteWorkspace(ctx context.Context, id int64) (int64,error) {
	tag,err:=q.db.Exec(ctx,deleteWorkspace,id)
	return tag.RowsAffected(),err
}

const countTeamResponsibilities = `-- name: CountTeamResponsibilities :one
SELECT count(*) FROM workspaces w WHERE w.kind='team' AND (w.owner_user_id=$1::bigint OR EXISTS(SELECT 1 FROM workspace_memberships m WHERE m.workspace_id=w.id AND m.user_id=$1::bigint))
`

func (q *Queries) CountTeamResponsibilities(ctx context.Context, userId int64) (int64,error) {
	var result int64
	err:=q.db.QueryRow(ctx,countTeamResponsibilities,userId).Scan(&result)
	return result,err
}


const updateTeamProfile = `-- name: UpdateTeamProfile :execrows
UPDATE workspaces SET name=$1::text, tagline=$2::text, logo_color=$3::text WHERE id=$4::bigint AND kind='team'
`
type UpdateTeamProfileParams struct { Name string; Tagline string; LogoColor string; ID int64 }
func(q *Queries) UpdateTeamProfile(ctx context.Context,arg UpdateTeamProfileParams)(int64,error){
	tag,err:=q.db.Exec(ctx,updateTeamProfile,arg.Name,arg.Tagline,arg.LogoColor,arg.ID)
	return tag.RowsAffected(),err
}
const deleteConfirmedEmptyTeam = `-- name: DeleteConfirmedEmptyTeam :execrows
DELETE FROM workspaces w WHERE w.id=$1::bigint AND w.kind='team' AND w.name=$2::text AND w.owner_user_id=$3::bigint
AND NOT EXISTS (SELECT 1 FROM workspace_memberships m WHERE m.workspace_id=w.id)
`
type DeleteConfirmedEmptyTeamParams struct { ID int64; Name string; OwnerUserID int64 }
func(q *Queries) DeleteConfirmedEmptyTeam(ctx context.Context,arg DeleteConfirmedEmptyTeamParams)(int64,error){
	tag,err:=q.db.Exec(ctx,deleteConfirmedEmptyTeam,arg.ID,arg.Name,arg.OwnerUserID)
	return tag.RowsAffected(),err
}
