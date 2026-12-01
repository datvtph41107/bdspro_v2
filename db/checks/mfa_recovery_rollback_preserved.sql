DO $test$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM totp_recovery_codes r
        JOIN user_totp_credentials c ON c.generation=r.generation
        JOIN users u ON u.id=c.user_id
        WHERE u.email='recovery-retirement@example.invalid'
        AND r.generation=decode(repeat('c1',16),'hex')
        AND r.code_hash=decode(repeat('c3',32),'hex')
        AND c.last_used_step=100
    ) THEN RAISE EXCEPTION 'recovery downgrade lost credential or hash'; END IF;
    RAISE NOTICE 'PASS: recovery downgrade refused without losing code';
END $test$;
DELETE FROM user_totp_credentials WHERE generation=decode(repeat('c1',16),'hex');
DO $test$ BEGIN
    IF EXISTS (SELECT 1 FROM totp_recovery_codes) THEN
        RAISE EXCEPTION 'recovery codes orphaned after lab credential removal';
    END IF;
    RAISE NOTICE 'PASS: recovery code cascade removes only credential-owned hashes';
END $test$;
