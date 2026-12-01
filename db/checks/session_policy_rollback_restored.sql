DO $test$ BEGIN
    IF NOT EXISTS(SELECT 1 FROM sessions WHERE token_hash=decode(repeat('b1',32),'hex') AND session_mode='legacy' AND expires_at=idle_expires_at)
        OR EXISTS(SELECT 1 FROM active_sessions WHERE token_hash=decode(repeat('b2',32),'hex')) THEN
        RAISE EXCEPTION 'policy upgrade extended or revived short session';
    END IF;
    RAISE NOTICE 'PASS: policy upgrade does not revive expired credential';
END $test$;
