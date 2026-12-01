BEGIN;
LOCK TABLE user_totp_credentials IN ACCESS EXCLUSIVE MODE;
LOCK TABLE mfa_login_proofs IN ACCESS EXCLUSIVE MODE;
LOCK TABLE mfa_verification_budgets IN ACCESS EXCLUSIVE MODE;
DO $guard$
BEGIN
    IF EXISTS (SELECT 1 FROM user_totp_credentials) THEN
        RAISE EXCEPTION 'MFA login downgrade refused: active credentials exist';
    END IF;
END
$guard$;
DROP TABLE mfa_verification_budgets;
DROP TABLE mfa_login_proofs;
COMMIT;
