BEGIN;
LOCK TABLE sessions IN ACCESS EXCLUSIVE MODE;
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM sessions WHERE revoked_at IS NULL AND expires_at>statement_timestamp()
        AND idle_expires_at>statement_timestamp() AND second_factor<>'unknown') THEN
        RAISE EXCEPTION 'revoke active sessions with recorded authentication evidence before downgrade';
    END IF;
END $$;
ALTER TABLE sessions DROP COLUMN idle_timeout_seconds, DROP COLUMN second_factor;
COMMIT;
