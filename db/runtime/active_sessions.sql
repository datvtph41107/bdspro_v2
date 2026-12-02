-- Canonical session validity predicate; required by existing SQLC queries.
CREATE OR REPLACE VIEW active_sessions AS
SELECT s.id, s.user_id, s.token_hash
FROM sessions s JOIN users u ON u.id = s.user_id
WHERE s.revoked_at IS NULL
  AND s.expires_at > statement_timestamp()
  AND s.idle_expires_at > statement_timestamp()
  AND u.email_verified_at IS NOT NULL;
