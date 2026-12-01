-- Disposable version-12 database only; rollback fixtures.
BEGIN;
DO $test$
DECLARE
    uid bigint;
    sid bigint;
    old_addr text := 'change-old-' || txid_current() || '@example.invalid';
    new_addr text := 'change-new-' || txid_current() || '@example.invalid';
    h bytea := decode(repeat('ab',32),'hex');
    stamp timestamptz := statement_timestamp();
BEGIN
    INSERT INTO users(display_name,email,email_verified_at)
    VALUES ('Email change lab',old_addr,stamp) RETURNING id INTO uid;
    INSERT INTO sessions(user_id,token_hash,expires_at,authenticated_at,last_seen_at,idle_expires_at)
    VALUES(uid,h,stamp+interval '7 days',stamp,stamp,stamp+interval '24 hours') RETURNING id INTO sid;
    INSERT INTO reauthentication_proofs(session_id,purpose,token_hash,expires_at)
    VALUES(sid,'change_email',decode(repeat('01',32),'hex'),stamp+interval '5 minutes');
    INSERT INTO email_change_requests(session_id,old_email,new_email,old_code_mac,new_code_mac,expires_at)
    VALUES(sid,old_addr,new_addr,h,decode(repeat('cd',32),'hex'),stamp+interval '5 minutes');
    BEGIN
        UPDATE email_change_requests SET attempts=6 WHERE session_id=sid;
        RAISE EXCEPTION 'attempt constraint failed';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    BEGIN
        UPDATE email_change_requests SET new_email=old_addr WHERE session_id=sid;
        RAISE EXCEPTION 'same email constraint failed';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    UPDATE users SET email=new_addr,email_verified_at=statement_timestamp() WHERE id=uid AND email=old_addr;
    IF NOT FOUND THEN RAISE EXCEPTION 'identity update failed'; END IF;
    IF NOT EXISTS(SELECT 1 FROM users WHERE id=uid AND email=new_addr) THEN RAISE EXCEPTION 'identity changed unexpectedly'; END IF;
    UPDATE sessions SET revoked_at=statement_timestamp(),revoke_reason='email_changed' WHERE id=sid;
    DELETE FROM email_change_requests WHERE session_id IN (SELECT id FROM sessions WHERE user_id=uid);
    DELETE FROM reauthentication_proofs WHERE session_id IN (SELECT id FROM sessions WHERE user_id=uid);
    IF EXISTS(SELECT 1 FROM active_sessions WHERE id=sid) OR EXISTS(SELECT 1 FROM email_change_requests WHERE session_id=sid) THEN
        RAISE EXCEPTION 'session cleanup assertion failed';
    END IF;
    RAISE NOTICE 'PASS: email change schema and SQL predicates';
END
$test$;
ROLLBACK;
