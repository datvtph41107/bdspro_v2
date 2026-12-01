BEGIN;
-- Downgrade loses username assignments; email login and user IDs remain.
ALTER TABLE email_verifications DROP COLUMN username;
ALTER TABLE users DROP COLUMN username;
COMMIT;
