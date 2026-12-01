BEGIN;
DROP TABLE email_change_requests;
DELETE FROM reauthentication_proofs WHERE purpose = 'change_email';
ALTER TABLE reauthentication_proofs DROP CONSTRAINT reauthentication_proofs_purpose_check,
    ADD CONSTRAINT reauthentication_proofs_purpose_check CHECK (purpose = 'change_password');
COMMIT;
