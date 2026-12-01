BEGIN;
-- Pending setup is deliberately discarded; it never grants authentication.
DROP TABLE pending_totp_enrollments;
COMMIT;
