CREATE TABLE totp_recovery_codes (
    generation BYTEA NOT NULL,
    code_hash BYTEA NOT NULL,
    PRIMARY KEY (generation, code_hash)
);
