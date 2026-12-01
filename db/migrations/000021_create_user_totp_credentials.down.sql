BEGIN;
-- Never silently remove an enabled authenticator to downgrade authentication.
LOCK TABLE user_totp_credentials IN ACCESS EXCLUSIVE MODE;
DO $guard$
BEGIN
    IF EXISTS (SELECT 1 FROM user_totp_credentials) THEN
        RAISE EXCEPTION 'MFA downgrade refused: active credentials exist';
    END IF;
END
$guard$;
DROP TABLE user_totp_credentials;
COMMIT;
