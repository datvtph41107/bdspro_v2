DO $test$ BEGIN
    IF to_regclass('public.password_resets') IS NULL THEN
        RAISE EXCEPTION 'legacy empty table not restored';
    END IF;
    IF EXISTS(SELECT 1 FROM password_resets) THEN
        RAISE EXCEPTION 'downgrade revived obsolete OTP proof';
    END IF;
    RAISE NOTICE 'PASS: legacy schema restored without obsolete credentials';
END $test$;
