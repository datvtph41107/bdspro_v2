-- Read-only migration preflight for the current legacy workspace schema.
-- Run on a restored staging snapshot before designing or applying migrations.
-- Only aggregate counts; no account names, credentials or identifiers.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SELECT 'personal_workspaces' AS metric, count(*) AS count FROM workspaces WHERE kind='personal'
UNION ALL SELECT 'legacy_team_rows', count(*) FROM workspaces WHERE kind='team'
UNION ALL SELECT 'unknown_workspace_kind', count(*) FROM workspaces WHERE kind NOT IN ('personal','team')
UNION ALL SELECT 'missing_workspace_owner', count(*) FROM workspaces w WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.id=w.owner_user_id)
UNION ALL SELECT 'owners_with_multiple_personal_rows', count(*) FROM (SELECT owner_user_id FROM workspaces WHERE kind='personal' GROUP BY owner_user_id HAVING count(*)>1) a
UNION ALL SELECT 'orphan_membership', count(*) FROM workspace_memberships m WHERE NOT EXISTS (SELECT 1 FROM workspaces w WHERE w.id=m.workspace_id) OR NOT EXISTS (SELECT 1 FROM users u WHERE u.id=m.user_id)
UNION ALL SELECT 'invalid_membership_role', count(*) FROM workspace_memberships WHERE role NOT IN ('editor','viewer')
UNION ALL SELECT 'membership_on_personal_or_owner', count(*) FROM workspace_memberships m JOIN workspaces w ON w.id=m.workspace_id WHERE w.kind<>'team' OR w.owner_user_id=m.user_id
UNION ALL SELECT 'orphan_invitation', count(*) FROM workspace_invitations i WHERE NOT EXISTS (SELECT 1 FROM workspaces w WHERE w.id=i.workspace_id) OR NOT EXISTS (SELECT 1 FROM users u WHERE u.id=i.user_id)
UNION ALL SELECT 'invalid_invitation_role', count(*) FROM workspace_invitations WHERE role NOT IN ('editor','viewer')
UNION ALL SELECT 'active_invitation_not_eligible', count(*) FROM workspace_invitations i JOIN workspaces w ON w.id=i.workspace_id JOIN users u ON u.id=i.user_id WHERE i.expires_at>statement_timestamp() AND (w.kind<>'team' OR w.owner_user_id=i.user_id OR u.email_verified_at IS NULL OR i.role NOT IN ('editor','viewer') OR EXISTS (SELECT 1 FROM workspace_memberships m WHERE m.workspace_id=w.id AND m.user_id=i.user_id))
UNION ALL SELECT 'duplicate_active_invitation_pair', count(*) FROM (SELECT workspace_id,user_id FROM workspace_invitations WHERE expires_at>statement_timestamp() GROUP BY workspace_id,user_id HAVING count(*)>1) a
UNION ALL SELECT 'orphan_grant', count(*) FROM workspace_session_grants g WHERE NOT EXISTS (SELECT 1 FROM workspaces w WHERE w.id=g.workspace_id) OR NOT EXISTS (SELECT 1 FROM sessions s WHERE s.id=g.session_id)
UNION ALL SELECT 'non_team_grant', count(*) FROM workspace_session_grants g JOIN workspaces w ON w.id=g.workspace_id WHERE w.kind<>'team'
UNION ALL SELECT 'revoked_grant_markers', count(*) FROM workspace_session_grants WHERE revoked_at IS NOT NULL
UNION ALL SELECT 'unrevoked_grants', count(*) FROM workspace_session_grants WHERE revoked_at IS NULL;
COMMIT;
