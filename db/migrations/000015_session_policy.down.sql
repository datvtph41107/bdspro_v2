BEGIN;
-- Old TouchSession always extends idle to 24h. Clamp short sessions to
-- their current idle deadline so rollback cannot extend a credential.
UPDATE sessions SET expires_at = LEAST(expires_at,idle_expires_at)
WHERE session_mode = 'short';
-- In-flight requests cannot preserve their policy with the old schema.
DELETE FROM google_oauth_requests;
ALTER TABLE google_oauth_requests DROP COLUMN stay_signed_in;
ALTER TABLE sessions DROP CONSTRAINT sessions_mode_valid, DROP COLUMN session_mode;
COMMIT;
