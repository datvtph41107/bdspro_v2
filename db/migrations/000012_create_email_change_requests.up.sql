BEGIN;

ALTER TABLE reauthentication_proofs DROP CONSTRAINT reauthentication_proofs_purpose_check,
    ADD CONSTRAINT reauthentication_proofs_purpose_check CHECK (purpose IN ('change_password','change_email'));

CREATE TABLE email_change_requests (
    session_id BIGINT PRIMARY KEY REFERENCES sessions(id) ON DELETE CASCADE,
    old_email TEXT NOT NULL,
    new_email TEXT NOT NULL,
    old_code_mac BYTEA NOT NULL CHECK (octet_length(old_code_mac) = 32),
    new_code_mac BYTEA NOT NULL CHECK (octet_length(new_code_mac) = 32),
    attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5),
    sent_at TIMESTAMPTZ NOT NULL DEFAULT statement_timestamp(),
    expires_at TIMESTAMPTZ NOT NULL,
    CHECK (old_email <> new_email),
    CHECK (old_email <> '' AND old_email = lower(btrim(old_email))),
    CHECK (new_email <> '' AND new_email = lower(btrim(new_email)))
);

COMMIT;
