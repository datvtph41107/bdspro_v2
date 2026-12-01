BEGIN;
LOCK TABLE workspaces,workspace_memberships,workspace_invitations IN ACCESS EXCLUSIVE MODE;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM workspaces) THEN RAISE EXCEPTION 'refuse downgrade with retained workspaces'; END IF; END $$;
DROP TABLE workspace_invitations;
DROP TABLE workspace_memberships;
DROP TABLE workspaces;
COMMIT;
