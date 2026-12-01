BEGIN;
DELETE FROM reauthentication_proofs WHERE purpose = 'unlink_google';
ALTER TABLE reauthentication_proofs DROP CONSTRAINT reauthentication_proofs_purpose_check,
    ADD CONSTRAINT reauthentication_proofs_purpose_check CHECK (purpose IN ('change_password','change_email'));
COMMIT;
