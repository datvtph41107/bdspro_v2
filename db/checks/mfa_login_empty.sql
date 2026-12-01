DO $test$ BEGIN
    IF EXISTS (SELECT 1 FROM mfa_login_proofs) OR EXISTS (SELECT 1 FROM mfa_verification_budgets) THEN
        RAISE EXCEPTION 'unexpected MFA login proof or budget data';
    END IF;
    RAISE NOTICE 'PASS: MFA login proof and budget stores empty';
END $test$;
