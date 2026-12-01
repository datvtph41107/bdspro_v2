BEGIN;
DO $test$
DECLARE uid bigint; sid bigint; stamp timestamptz := statement_timestamp();
BEGIN
    INSERT INTO users(display_name,email,email_verified_at)
    VALUES ('Link fixture','email-change-link-check@example.invalid',stamp) RETURNING id INTO uid;
    INSERT INTO sessions(user_id,token_hash,expires_at,authenticated_at,last_seen_at,idle_expires_at)
    VALUES(uid,decode(repeat('d1',32),'hex'),stamp+interval '1 hour',stamp,stamp,stamp+interval '30 minutes') RETURNING id INTO sid;
    BEGIN
        INSERT INTO email_change_requests(session_id,old_email,new_email,link_hash,expires_at)
        VALUES(sid,'email-change-link-check@example.invalid','new-link-check@example.invalid',decode('01','hex'),stamp+interval '10 minutes');
        RAISE EXCEPTION 'short link hash accepted';
    EXCEPTION WHEN check_violation THEN NULL; END;
    INSERT INTO email_change_requests(session_id,old_email,new_email,link_hash,expires_at)
    VALUES(sid,'email-change-link-check@example.invalid','new-link-check@example.invalid',decode(repeat('d2',32),'hex'),stamp+interval '10 minutes');
    BEGIN
        UPDATE email_change_requests SET new_email=old_email WHERE session_id=sid;
        RAISE EXCEPTION 'same email accepted';
    EXCEPTION WHEN check_violation THEN NULL; END;
    RAISE NOTICE 'PASS: email change link schema and hash constraint';
END $test$;
ROLLBACK;
