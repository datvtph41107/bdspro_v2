DO $test$ BEGIN
    IF to_regclass('public.password_resets') IS NOT NULL THEN
        RAISE EXCEPTION 'legacy OTP recovery table still exists';
    END IF;
    RAISE NOTICE 'PASS: legacy OTP recovery store absent';
END $test$;
