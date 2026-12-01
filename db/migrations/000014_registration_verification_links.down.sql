BEGIN;
-- Completed receipts are not pending signup credentials.
DELETE FROM email_verifications WHERE verified_user_id IS NOT NULL;
ALTER TABLE email_verifications
    DROP CONSTRAINT email_verifications_completed,
    DROP CONSTRAINT email_verifications_link_hash_length,
    DROP COLUMN verified_user_id,
    DROP COLUMN link_hash;
COMMIT;
