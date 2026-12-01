BEGIN;
-- Do not reinterpret old OTPs as link capabilities.
DELETE FROM email_change_requests;
DELETE FROM reauthentication_proofs WHERE purpose = 'change_email';
ALTER TABLE email_change_requests
    DROP COLUMN old_code_mac, DROP COLUMN new_code_mac, DROP COLUMN attempts,
    ADD COLUMN link_hash BYTEA NOT NULL CHECK (octet_length(link_hash) = 32);
COMMIT;
