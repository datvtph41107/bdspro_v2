BEGIN;
ALTER TABLE email_verifications
    ADD COLUMN link_hash BYTEA,
    ADD COLUMN verified_user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    ADD CONSTRAINT email_verifications_link_hash_length CHECK (link_hash IS NULL OR octet_length(link_hash) = 32),
    ADD CONSTRAINT email_verifications_completed CHECK (
        verified_user_id IS NULL OR
        (password_hash = '' AND display_name = '' AND octet_length(code_mac) = 0 AND link_hash IS NULL)
    );
COMMIT;
