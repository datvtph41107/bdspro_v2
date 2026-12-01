BEGIN;
-- Generation is globally unique and owned by exactly one active credential.
-- Do not duplicate the user_id ownership relationship.
CREATE TABLE totp_recovery_codes (
    generation BYTEA NOT NULL REFERENCES user_totp_credentials(generation) ON DELETE CASCADE,
    code_hash BYTEA NOT NULL CHECK (octet_length(code_hash) = 32),
    PRIMARY KEY (generation, code_hash)
);
COMMIT;
