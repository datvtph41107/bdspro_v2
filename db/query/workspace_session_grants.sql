-- name: IssueWorkspaceGrant :execrows
INSERT INTO workspace_session_grants(workspace_id,session_id,expires_at)
SELECT w.id,s.id,LEAST(s.expires_at,s.authenticated_at+interval '12 hours')
FROM workspaces w CROSS JOIN sessions s
WHERE w.id=sqlc.arg(workspace_id)::bigint AND w.kind='team'
AND s.id=sqlc.arg(session_id)::bigint AND s.id IN (SELECT id FROM active_sessions)
AND s.authenticated_at+interval '12 hours'>statement_timestamp()
AND (w.owner_user_id=s.user_id OR EXISTS(SELECT 1 FROM workspace_memberships m WHERE m.workspace_id=w.id AND m.user_id=s.user_id))
ON CONFLICT(workspace_id,session_id) DO NOTHING;

-- name: GetActiveWorkspaceGrantDeadline :one
SELECT g.expires_at FROM workspace_session_grants g
WHERE g.workspace_id=sqlc.arg(workspace_id)::bigint AND g.session_id=sqlc.arg(session_id)::bigint
AND g.revoked_at IS NULL AND g.expires_at>statement_timestamp()
AND g.session_id IN (SELECT id FROM active_sessions);

-- name: RevokeWorkspaceUserGrants :exec
-- Insert terminal markers even for eligible sessions that have not opened this team.
-- A revoked grant cannot be reissued on the same session.
INSERT INTO workspace_session_grants(workspace_id,session_id,expires_at,revoked_at)
SELECT sqlc.arg(workspace_id)::bigint,s.id,LEAST(s.expires_at,s.authenticated_at+interval '12 hours'),statement_timestamp()
FROM sessions s WHERE s.user_id=sqlc.arg(user_id)::bigint
AND s.id IN (SELECT id FROM active_sessions)
AND s.authenticated_at+interval '12 hours'>statement_timestamp()
ON CONFLICT(workspace_id,session_id) DO UPDATE SET revoked_at=EXCLUDED.revoked_at
WHERE workspace_session_grants.revoked_at IS NULL;
