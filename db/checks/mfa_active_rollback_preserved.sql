DO $test$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM user_totp_credentials c JOIN users u ON u.id=c.user_id
        WHERE u.email='recovery-retirement@example.invalid'
        AND c.generation=decode(repeat('b1',16),'hex')
        AND c.secret_envelope=decode(repeat('b2',53),'hex') AND c.last_used_step=100)
    THEN RAISE EXCEPTION 'active MFA downgrade guard lost fixture'; END IF;
    RAISE NOTICE 'PASS: downgrade refused without removing active credential';
END $test$;
-- Remove only the deliberately created lab fixture before empty downgrade.
DELETE FROM user_totp_credentials WHERE generation=decode(repeat('b1',16),'hex');
