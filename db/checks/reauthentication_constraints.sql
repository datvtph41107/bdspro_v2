-- Run on disposable schema version 11; fixtures roll back (sequences may advance).
BEGIN;
DO $test$
DECLARE
    uid bigint;
    sid_a bigint;
    sid_b bigint;
    h bytea := decode(repeat('ab',32),'hex');
    new_h bytea := decode(repeat('cd',32),'hex');
    n bigint;
BEGIN
    INSERT INTO users(display_name,email,email_verified_at)
    VALUES ('Reauth lab','reauth-' || txid_current() || '@example.invalid',statement_timestamp())
    RETURNING id INTO uid;
    INSERT INTO sessions(user_id,token_hash,expires_at,authenticated_at,last_seen_at,idle_expires_at)
    VALUES (uid,decode(repeat('01',32),'hex'),statement_timestamp()+interval '7 days',
        statement_timestamp(),statement_timestamp(),statement_timestamp()+interval '24 hours') RETURNING id INTO sid_a;
    INSERT INTO sessions(user_id,token_hash,expires_at,authenticated_at,last_seen_at,idle_expires_at)
    VALUES (uid,decode(repeat('02',32),'hex'),statement_timestamp()+interval '7 days',
        statement_timestamp(),statement_timestamp(),statement_timestamp()+interval '24 hours') RETURNING id INTO sid_b;
    INSERT INTO reauthentication_proofs(session_id,purpose,token_hash,expires_at)
    VALUES(sid_a,'change_password',h,statement_timestamp()+interval '5 minutes');
    DELETE FROM reauthentication_proofs WHERE session_id=sid_b AND purpose='change_password' AND token_hash=h
        AND expires_at>statement_timestamp() AND session_id IN (SELECT id FROM active_sessions);
    IF FOUND THEN RAISE EXCEPTION 'proof crossed session boundary'; END IF;
    DELETE FROM reauthentication_proofs WHERE session_id=sid_a AND purpose='delete_account' AND token_hash=h
        AND expires_at>statement_timestamp() AND session_id IN (SELECT id FROM active_sessions);
    IF FOUND THEN RAISE EXCEPTION 'proof crossed purpose boundary'; END IF;
    UPDATE reauthentication_proofs SET token_hash=new_h WHERE session_id=sid_a;
    DELETE FROM reauthentication_proofs WHERE session_id=sid_a AND purpose='change_password' AND token_hash=h
        AND expires_at>statement_timestamp() AND session_id IN (SELECT id FROM active_sessions);
    IF FOUND THEN RAISE EXCEPTION 'superseded proof accepted'; END IF;
    DELETE FROM reauthentication_proofs WHERE session_id=sid_a AND purpose='change_password' AND token_hash=new_h
        AND expires_at>statement_timestamp() AND session_id IN (SELECT id FROM active_sessions);
    GET DIAGNOSTICS n=ROW_COUNT;
    IF n<>1 THEN RAISE EXCEPTION 'valid proof not consumed'; END IF;
    DELETE FROM reauthentication_proofs WHERE session_id=sid_a AND purpose='change_password' AND token_hash=new_h;
    IF FOUND THEN RAISE EXCEPTION 'proof replay accepted'; END IF;
    INSERT INTO reauthentication_proofs VALUES(sid_a,'change_password',h,statement_timestamp()-interval '1 second');
    DELETE FROM reauthentication_proofs WHERE session_id=sid_a AND purpose='change_password' AND token_hash=h
        AND expires_at>statement_timestamp() AND session_id IN (SELECT id FROM active_sessions);
    IF FOUND THEN RAISE EXCEPTION 'expired proof accepted'; END IF;
    UPDATE reauthentication_proofs SET expires_at=statement_timestamp()+interval '5 minutes' WHERE session_id=sid_a;
    UPDATE sessions SET revoked_at=statement_timestamp(),revoke_reason='logout' WHERE id=sid_a;
    DELETE FROM reauthentication_proofs WHERE session_id=sid_a AND purpose='change_password' AND token_hash=h
        AND expires_at>statement_timestamp() AND session_id IN (SELECT id FROM active_sessions);
    IF FOUND THEN RAISE EXCEPTION 'revoked session proof accepted'; END IF;
    IF NOT EXISTS(SELECT 1 FROM active_sessions WHERE id=sid_b) THEN RAISE EXCEPTION 'other session unexpectedly revoked'; END IF;
    RAISE NOTICE 'PASS: reauthentication SQL predicate assertions';
END
$test$;
ROLLBACK;
