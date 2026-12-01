BEGIN;
-- Link capabilities cannot become legacy OTPs.
DELETE FROM email_change_requests;
DELETE FROM reauthentication_proofs WHERE purpose = 'change_email';
ALTER TABLE email_change_requests
    DROP COLUMN link_hash,
    ADD COLUMN old_code_mac BYTEA NOT NULL CHECK (octet_length(old_code_mac) = 32),
    ADD COLUMN new_code_mac BYTEA NOT NULL CHECK (octet_length(new_code_mac) = 32),
    ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5);
COMMIT;
