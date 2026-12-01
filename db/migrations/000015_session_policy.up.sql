BEGIN;
-- Existing sessions keep their deadlines and legacy renewal behavior.
ALTER TABLE sessions ADD COLUMN session_mode TEXT NOT NULL DEFAULT 'legacy',
    ADD CONSTRAINT sessions_mode_valid CHECK (session_mode IN ('legacy','short','remembered'));
-- Existing OAuth requests default to short; no client-supplied callback override.
ALTER TABLE google_oauth_requests ADD COLUMN stay_signed_in BOOLEAN NOT NULL DEFAULT FALSE;
COMMIT;
