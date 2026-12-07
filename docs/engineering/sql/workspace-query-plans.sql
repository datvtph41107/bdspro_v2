-- Read-only EXPLAIN estimates; no execution of mutations, no ANALYZE.
-- Use a restored staging snapshot with representative IDs, e.g.
-- psql -X -v ON_ERROR_STOP=1 -v actor_id=17 -v workspace_id=25 -v session_id=31 -f docs/engineering/sql/workspace-query-plans.sql
-- The plan may expose fixture IDs. Do not publish raw production plans.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
EXPLAIN (COSTS ON)
SELECT w.id FROM workspaces w WHERE w.owner_user_id=:'actor_id'::bigint AND w.kind IN ('personal','team')
UNION ALL
SELECT w.id FROM workspace_memberships m JOIN workspaces w ON w.id=m.workspace_id
WHERE m.user_id=:'actor_id'::bigint AND w.owner_user_id<>:'actor_id'::bigint AND w.kind='team' AND m.role IN ('editor','viewer');
EXPLAIN (COSTS ON)
SELECT count(*) FROM workspaces w WHERE w.kind='team' AND (w.owner_user_id=:'actor_id'::bigint OR EXISTS (SELECT 1 FROM workspace_memberships m WHERE m.workspace_id=w.id AND m.user_id=:'actor_id'::bigint));
EXPLAIN (COSTS ON)
SELECT id FROM workspace_invitations WHERE user_id=:'actor_id'::bigint AND expires_at>statement_timestamp() ORDER BY id;
EXPLAIN (COSTS ON)
SELECT id FROM workspace_invitations WHERE workspace_id=:'workspace_id'::bigint AND expires_at>statement_timestamp() ORDER BY id;
EXPLAIN (COSTS ON)
SELECT workspace_id FROM workspace_session_grants WHERE session_id=:'session_id'::bigint;
EXPLAIN (COSTS ON)
SELECT id FROM workspace_invitations WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500;
COMMIT;
