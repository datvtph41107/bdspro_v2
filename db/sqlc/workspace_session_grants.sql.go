// Provisional binding; regenerate with make sqlc.
package db

import (
 "context"
 "github.com/jackc/pgx/v5/pgtype"
)

const issueWorkspaceGrant = `-- name: IssueWorkspaceGrant :execrows
INSERT INTO workspace_session_grants(workspace_id,session_id,expires_at)
SELECT w.id,s.id,LEAST(s.expires_at,s.authenticated_at+interval '12 hours')
FROM workspaces w CROSS JOIN sessions s
WHERE w.id=$1::bigint AND w.kind='team'
AND s.id=$2::bigint AND s.id IN (SELECT id FROM active_sessions)
AND s.authenticated_at+interval '12 hours'>statement_timestamp()
AND (w.owner_user_id=s.user_id OR EXISTS(SELECT 1 FROM workspace_memberships m WHERE m.workspace_id=w.id AND m.user_id=s.user_id))
ON CONFLICT(workspace_id,session_id) DO NOTHING`

type IssueWorkspaceGrantParams struct { WorkspaceID int64; SessionID int64 }
func (q *Queries) IssueWorkspaceGrant(ctx context.Context,arg IssueWorkspaceGrantParams) (int64,error) {
tag,err:=q.db.Exec(ctx,issueWorkspaceGrant,arg.WorkspaceID,arg.SessionID)
return tag.RowsAffected(),err
}

const getActiveWorkspaceGrantDeadline = `-- name: GetActiveWorkspaceGrantDeadline :one
SELECT g.expires_at FROM workspace_session_grants g
WHERE g.workspace_id=$1::bigint AND g.session_id=$2::bigint
AND g.revoked_at IS NULL AND g.expires_at>statement_timestamp()
AND g.session_id IN (SELECT id FROM active_sessions)`

type GetActiveWorkspaceGrantDeadlineParams struct { WorkspaceID int64; SessionID int64 }
func (q *Queries) GetActiveWorkspaceGrantDeadline(ctx context.Context,arg GetActiveWorkspaceGrantDeadlineParams) (pgtype.Timestamptz,error) {
var result pgtype.Timestamptz
err:=q.db.QueryRow(ctx,getActiveWorkspaceGrantDeadline,arg.WorkspaceID,arg.SessionID).Scan(&result)
return result,err
}

const revokeWorkspaceUserGrants = `-- name: RevokeWorkspaceUserGrants :exec
-- Insert terminal markers even for eligible sessions that have not opened this team.
-- A revoked grant cannot be reissued on the same session.
INSERT INTO workspace_session_grants(workspace_id,session_id,expires_at,revoked_at)
SELECT $1::bigint,s.id,LEAST(s.expires_at,s.authenticated_at+interval '12 hours'),statement_timestamp()
FROM sessions s WHERE s.user_id=$2::bigint
AND s.id IN (SELECT id FROM active_sessions)
AND s.authenticated_at+interval '12 hours'>statement_timestamp()
ON CONFLICT(workspace_id,session_id) DO UPDATE SET revoked_at=EXCLUDED.revoked_at
WHERE workspace_session_grants.revoked_at IS NULL`

type RevokeWorkspaceUserGrantsParams struct { WorkspaceID int64; UserID int64 }
func (q *Queries) RevokeWorkspaceUserGrants(ctx context.Context,arg RevokeWorkspaceUserGrantsParams) error {
_,err:=q.db.Exec(ctx,revokeWorkspaceUserGrants,arg.WorkspaceID,arg.UserID)
return err
}

