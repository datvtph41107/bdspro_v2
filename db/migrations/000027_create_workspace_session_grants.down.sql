BEGIN;
LOCK TABLE workspace_session_grants IN ACCESS EXCLUSIVE MODE;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM workspace_session_grants) THEN RAISE EXCEPTION 'refuse downgrade with retained team grants'; END IF; END $$;
DROP TABLE workspace_session_grants;
COMMIT;
