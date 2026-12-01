DO $test$ BEGIN
    IF EXISTS (SELECT 1 FROM pending_totp_enrollments) THEN
        RAISE EXCEPTION 'pending enrollment resurrected';
    END IF;
    RAISE NOTICE 'PASS: pending enrollments empty after upgrade';
END $test$;
