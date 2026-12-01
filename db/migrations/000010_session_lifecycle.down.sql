BEGIN;

DROP VIEW active_sessions;
DROP INDEX sessions_user_id_idx;

-- Remove the v10-only deadline invariant before shortening expires_at.
-- A revoked credential can have revoked_at earlier than idle_expires_at.
ALTER TABLE sessions DROP CONSTRAINT sessions_idle_limit;

-- The older application only checks expires_at. Never resurrect revoked
-- or idle-expired credentials when rolling back the schema.
UPDATE sessions SET expires_at = LEAST(expires_at, idle_expires_at, COALESCE(revoked_at, expires_at));
ALTER TABLE sessions
    DROP CONSTRAINT sessions_revocation_consistent,
    DROP CONSTRAINT sessions_user_fk,
    DROP CONSTRAINT sessions_token_hash_unique,
    DROP COLUMN revoke_reason,
    DROP COLUMN revoked_at,
    DROP COLUMN idle_expires_at,
    DROP COLUMN last_seen_at,
    DROP COLUMN authenticated_at,
    DROP COLUMN user_agent,
    DROP COLUMN auth_method,
    DROP COLUMN id;

COMMIT;
