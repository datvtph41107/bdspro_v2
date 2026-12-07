-- name: IssueWorkspaceGrant :execrows
INSERT INTO workspace_session_grants(workspace_id,session_id,expires_at)
SELECT w.id,s.id,LEAST(s.expires_at,s.authenticated_at+interval '12 hours')
FROM workspaces w CROSS JOIN sessions s JOIN users u ON u.id = s.user_id
WHERE w.id=sqlc.arg(workspace_id)::bigint AND w.kind='team'
AND s.id=sqlc.arg(session_id)::bigint AND s.revoked_at IS NULL
  AND s.expires_at > statement_timestamp()
  AND s.idle_expires_at > statement_timestamp()
  AND u.email_verified_at IS NOT NULL
AND s.authenticated_at+interval '12 hours'>statement_timestamp()
AND (w.owner_user_id=s.user_id OR EXISTS(SELECT 1 FROM workspace_memberships m WHERE m.workspace_id=w.id AND m.user_id=s.user_id AND m.role IN ('editor', 'viewer')))
ON CONFLICT(workspace_id,session_id) DO NOTHING;

-- name: GetActiveWorkspaceGrantDeadline :one
SELECT g.expires_at FROM workspace_session_grants g
JOIN sessions s ON s.id = g.session_id
JOIN users u ON u.id = s.user_id
JOIN workspaces w ON w.id = g.workspace_id
WHERE g.workspace_id=sqlc.arg(workspace_id)::bigint AND g.session_id=sqlc.arg(session_id)::bigint
AND g.revoked_at IS NULL AND g.expires_at>statement_timestamp()
AND w.kind = 'team'
AND (w.owner_user_id=s.user_id OR EXISTS(SELECT 1 FROM workspace_memberships m WHERE m.workspace_id=w.id AND m.user_id=s.user_id AND m.role IN ('editor', 'viewer')))
AND s.revoked_at IS NULL
  AND s.expires_at > statement_timestamp()
  AND s.idle_expires_at > statement_timestamp()
  AND u.email_verified_at IS NOT NULL;

-- name: RevokeWorkspaceUserGrants :exec
-- Insert terminal markers even for eligible sessions that have not opened this team.
-- A revoked grant cannot be reissued on the same session.
INSERT INTO workspace_session_grants(workspace_id,session_id,expires_at,revoked_at)
SELECT sqlc.arg(workspace_id)::bigint,s.id,LEAST(s.expires_at,s.authenticated_at+interval '12 hours'),statement_timestamp()
FROM sessions s JOIN users u ON u.id = s.user_id
WHERE s.user_id=sqlc.arg(user_id)::bigint
AND s.revoked_at IS NULL
  AND s.expires_at > statement_timestamp()
  AND s.idle_expires_at > statement_timestamp()
  AND u.email_verified_at IS NOT NULL
AND s.authenticated_at+interval '12 hours'>statement_timestamp()
ON CONFLICT(workspace_id,session_id) DO UPDATE SET revoked_at=EXCLUDED.revoked_at
WHERE workspace_session_grants.revoked_at IS NULL;
