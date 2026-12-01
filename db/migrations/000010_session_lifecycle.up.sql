BEGIN;

ALTER TABLE sessions
    ADD COLUMN id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ADD COLUMN auth_method TEXT NOT NULL DEFAULT 'legacy',
    ADD COLUMN user_agent TEXT NOT NULL DEFAULT '',
    ADD COLUMN authenticated_at TIMESTAMPTZ,
    ADD COLUMN last_seen_at TIMESTAMPTZ,
    ADD COLUMN idle_expires_at TIMESTAMPTZ,
    ADD COLUMN revoked_at TIMESTAMPTZ,
    ADD COLUMN revoke_reason TEXT NOT NULL DEFAULT '';

-- Legacy rows have no activity history. Use known creation time rather than
-- inventing a last-access time or extending an old credential.
UPDATE sessions SET authenticated_at = created_at, last_seen_at = created_at,
    idle_expires_at = LEAST(expires_at, created_at + interval '24 hours');

ALTER TABLE sessions
    ALTER COLUMN authenticated_at SET NOT NULL,
    ALTER COLUMN last_seen_at SET NOT NULL,
    ALTER COLUMN idle_expires_at SET NOT NULL,
    ADD CONSTRAINT sessions_token_hash_unique UNIQUE (token_hash),
    ADD CONSTRAINT sessions_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
    ADD CONSTRAINT sessions_idle_limit CHECK (idle_expires_at <= expires_at),
    ADD CONSTRAINT sessions_revocation_consistent CHECK (
        (revoked_at IS NULL AND revoke_reason = '') OR
        (revoked_at IS NOT NULL AND revoke_reason <> '')
    );

CREATE INDEX sessions_user_id_idx ON sessions(user_id);

-- All authorization reads use this single validity predicate.
CREATE VIEW active_sessions AS
SELECT s.id, s.user_id, s.token_hash
FROM sessions s JOIN users u ON u.id = s.user_id
WHERE s.revoked_at IS NULL
  AND s.expires_at > statement_timestamp()
  AND s.idle_expires_at > statement_timestamp()
  AND u.email_verified_at IS NOT NULL;

COMMIT;
