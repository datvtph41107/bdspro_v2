DO $test$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM mfa_login_proofs p JOIN user_totp_credentials c ON c.generation=p.generation
        JOIN mfa_verification_budgets b ON b.user_id=c.user_id
        WHERE p.token_hash=decode(repeat('d1',32),'hex') AND p.browser_hash=decode(repeat('d2',32),'hex')
          AND p.primary_method='password' AND p.stay_signed_in AND p.transport='cookie' AND b.attempts=5
    ) THEN RAISE EXCEPTION 'MFA login downgrade lost proof or budget'; END IF;
    RAISE NOTICE 'PASS: MFA login downgrade refused without losing proof or budget';
END $test$;
