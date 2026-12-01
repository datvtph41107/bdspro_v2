DO $test$ BEGIN
    IF NOT EXISTS(SELECT 1 FROM sessions WHERE token_hash=decode(repeat('b1',32),'hex') AND expires_at=idle_expires_at)
        OR NOT EXISTS(SELECT 1 FROM sessions WHERE token_hash=decode(repeat('b2',32),'hex') AND expires_at=idle_expires_at)
        OR EXISTS(SELECT 1 FROM active_sessions WHERE token_hash=decode(repeat('b2',32),'hex')) THEN
        RAISE EXCEPTION 'rollback failed to clamp short session';
    END IF;
    RAISE NOTICE 'PASS: policy downgrade preserves current short-session deadline';
END $test$;
