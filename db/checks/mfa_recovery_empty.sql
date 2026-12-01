DO $test$ BEGIN
    IF EXISTS (SELECT 1 FROM totp_recovery_codes) THEN
        RAISE EXCEPTION 'unexpected recovery code store data';
    END IF;
    RAISE NOTICE 'PASS: recovery code store empty';
END $test$;
