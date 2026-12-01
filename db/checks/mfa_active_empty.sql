DO $test$ BEGIN
    IF EXISTS (SELECT 1 FROM user_totp_credentials) THEN
        RAISE EXCEPTION 'unexpected active MFA credential';
    END IF;
    RAISE NOTICE 'PASS: active MFA store empty';
END $test$;
