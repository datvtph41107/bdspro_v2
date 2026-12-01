-- Disposable version-10 database only. Rows roll back; sequences can advance.
BEGIN;
DO $test$
DECLARE
    uid bigint;
    sid bigint;
    other_sid bigint;
    idle_sid bigint;
    expired_sid bigint;
    unverified_uid bigint;
    unverified_sid bigint;
    h bytea := decode(md5(random()::text || txid_current()::text), 'hex');
    stamp timestamptz := statement_timestamp();
BEGIN
    INSERT INTO users(display_name,email,email_verified_at)
    VALUES ('Session lab','session-lab-' || txid_current() || '@example.invalid',stamp) RETURNING id INTO uid;
    INSERT INTO users(display_name,email)
    VALUES ('Unverified','session-unverified-' || txid_current() || '@example.invalid') RETURNING id INTO unverified_uid;

    INSERT INTO sessions(user_id,token_hash,expires_at,authenticated_at,last_seen_at,idle_expires_at)
    VALUES(uid,h || h,stamp + interval '7 days',stamp,stamp,stamp + interval '24 hours') RETURNING id INTO sid;
    INSERT INTO sessions(user_id,token_hash,expires_at,authenticated_at,last_seen_at,idle_expires_at)
    VALUES(uid,h || decode(md5('other'),'hex'),stamp + interval '7 days',stamp,stamp,stamp + interval '24 hours') RETURNING id INTO other_sid;
    INSERT INTO sessions(user_id,token_hash,expires_at,authenticated_at,last_seen_at,idle_expires_at)
    VALUES(uid,h || decode(md5('idle'),'hex'),stamp + interval '1 day',stamp - interval '2 days',stamp - interval '2 days',stamp - interval '1 day') RETURNING id INTO idle_sid;
    INSERT INTO sessions(user_id,token_hash,expires_at,authenticated_at,last_seen_at,idle_expires_at)
    VALUES(uid,h || decode(md5('expired'),'hex'),stamp - interval '1 hour',stamp - interval '7 days',stamp - interval '1 day',stamp - interval '1 hour') RETURNING id INTO expired_sid;
    INSERT INTO sessions(user_id,token_hash,expires_at,authenticated_at,last_seen_at,idle_expires_at)
    VALUES(unverified_uid,h || decode(md5('unverified'),'hex'),stamp + interval '7 days',stamp,stamp,stamp + interval '24 hours') RETURNING id INTO unverified_sid;
    IF (SELECT count(*) FROM active_sessions WHERE user_id=uid) <> 2 OR EXISTS(SELECT 1 FROM active_sessions WHERE id=unverified_sid) THEN
        RAISE EXCEPTION 'incorrect initial active sessions';
    END IF;
    UPDATE sessions SET revoked_at=statement_timestamp(),revoke_reason='revoked_by_user'
    WHERE id=other_sid AND user_id=uid AND id IN (SELECT id FROM active_sessions);
    IF EXISTS(SELECT 1 FROM active_sessions WHERE id=other_sid) OR NOT EXISTS(SELECT 1 FROM active_sessions WHERE id=sid) THEN
        RAISE EXCEPTION 'revoke one failed';
    END IF;
    UPDATE sessions SET last_seen_at=statement_timestamp(),idle_expires_at=LEAST(expires_at,statement_timestamp()+interval '24 hours')
    WHERE id=idle_sid AND id IN (SELECT id FROM active_sessions);
    IF FOUND THEN RAISE EXCEPTION 'expired session was revived'; END IF;
    UPDATE sessions SET revoked_at=statement_timestamp(),revoke_reason='password_reset'
    WHERE user_id=uid AND id IN (SELECT id FROM active_sessions);
    IF EXISTS(SELECT 1 FROM active_sessions WHERE user_id=uid) THEN RAISE EXCEPTION 'reset revocation failed'; END IF;
    IF (SELECT revoke_reason FROM sessions WHERE id=other_sid) <> 'revoked_by_user' THEN RAISE EXCEPTION 'previous reason overwritten'; END IF;
    RAISE NOTICE 'PASS: session validity and revocation assertions';
END
$test$;
ROLLBACK;
