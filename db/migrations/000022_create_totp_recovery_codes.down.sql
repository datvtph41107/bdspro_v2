BEGIN;
-- Refuse even if the active user's recovery codes are already exhausted.
LOCK TABLE user_totp_credentials IN ACCESS EXCLUSIVE MODE;
LOCK TABLE totp_recovery_codes IN ACCESS EXCLUSIVE MODE;
DO $guard$
BEGIN
    IF EXISTS (SELECT 1 FROM user_totp_credentials) THEN
        RAISE EXCEPTION 'MFA recovery downgrade refused: active credentials exist';
    END IF;
END
$guard$;
DROP TABLE totp_recovery_codes;
COMMIT;
