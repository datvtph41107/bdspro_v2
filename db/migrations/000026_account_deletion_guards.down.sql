BEGIN;
LOCK TABLE account_deletion_guards IN ACCESS EXCLUSIVE MODE;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM account_deletion_guards WHERE expires_at>statement_timestamp()) THEN RAISE EXCEPTION 'wait for deletion guards to expire before downgrade'; END IF; END $$;
DROP TABLE account_deletion_guards;
COMMIT;
