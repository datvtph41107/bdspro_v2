-- Disposable version-13 database only. Fixtures roll back; sequences may advance.
BEGIN;
DO $test$
DECLARE
    uid bigint;
    other_uid bigint;
    sid bigint;
    other_sid bigint;
    mapping_id bigint;
    subject text := 'methods-' || txid_current()::text;
    stamp timestamptz := statement_timestamp();
    proof bytea := decode(md5(subject) || md5(subject || 'proof'),'hex');
    n bigint;
BEGIN
    INSERT INTO users(display_name,email,email_verified_at)
    VALUES ('Methods lab',subject || '@example.invalid',stamp) RETURNING id INTO uid;
    INSERT INTO users(display_name,email,email_verified_at)
    VALUES ('Other account',subject || '-other@example.invalid',stamp) RETURNING id INTO other_uid;
    INSERT INTO user_oauth_accounts(user_id,provider,provider_user_id)
    VALUES(uid,'google',subject) RETURNING id INTO mapping_id;
    INSERT INTO sessions(user_id,token_hash,expires_at,authenticated_at,last_seen_at,idle_expires_at)
    VALUES(uid,decode(md5(subject || 'token') || md5(subject || 'a'),'hex'),stamp+interval '7 days',stamp,stamp,stamp+interval '24 hours') RETURNING id INTO sid;
    INSERT INTO sessions(user_id,token_hash,expires_at,authenticated_at,last_seen_at,idle_expires_at)
    VALUES(other_uid,decode(md5(subject || 'token') || md5(subject || 'b'),'hex'),stamp+interval '7 days',stamp,stamp,stamp+interval '24 hours') RETURNING id INTO other_sid;

    DELETE FROM user_oauth_accounts o WHERE o.id=mapping_id AND o.user_id=uid AND o.provider='google' AND o.provider_user_id=subject
       AND EXISTS(SELECT 1 FROM users u WHERE u.id=o.user_id AND u.password_hash IS NOT NULL);
    IF FOUND THEN RAISE EXCEPTION 'last method deletion allowed'; END IF;
    UPDATE users SET password_hash='synthetic-fixture-not-a-password' WHERE id=uid;
    INSERT INTO reauthentication_proofs(session_id,purpose,token_hash,expires_at)
    VALUES(sid,'unlink_google',proof,stamp+interval '5 minutes');

    DELETE FROM reauthentication_proofs WHERE session_id=sid AND purpose='change_email' AND token_hash=proof;
    IF FOUND THEN RAISE EXCEPTION 'wrong purpose consumed'; END IF;
    DELETE FROM reauthentication_proofs WHERE session_id=other_sid AND purpose='unlink_google' AND token_hash=proof;
    IF FOUND THEN RAISE EXCEPTION 'wrong session consumed'; END IF;
    DELETE FROM reauthentication_proofs WHERE session_id=sid AND purpose='unlink_google' AND token_hash=proof
        AND expires_at>statement_timestamp() AND session_id IN (SELECT id FROM active_sessions);
    GET DIAGNOSTICS n=ROW_COUNT;
    IF n<>1 THEN RAISE EXCEPTION 'unlink proof not consumed'; END IF;
    DELETE FROM user_oauth_accounts o WHERE o.id=mapping_id AND o.user_id=other_uid AND o.provider='google' AND o.provider_user_id=subject
        AND EXISTS(SELECT 1 FROM users u WHERE u.id=o.user_id AND u.password_hash IS NOT NULL);
    IF FOUND THEN RAISE EXCEPTION 'cross-account unlink accepted'; END IF;
    DELETE FROM user_oauth_accounts o WHERE o.id=mapping_id AND o.user_id=uid AND o.provider='google' AND o.provider_user_id=subject
        AND EXISTS(SELECT 1 FROM users u WHERE u.id=o.user_id AND u.password_hash IS NOT NULL);
    GET DIAGNOSTICS n=ROW_COUNT;
    IF n<>1 THEN RAISE EXCEPTION 'valid unlink failed'; END IF;
    UPDATE sessions SET revoked_at=statement_timestamp(),revoke_reason='google_unlinked'
    WHERE user_id=uid AND id IN (SELECT id FROM active_sessions);
    IF NOT EXISTS(SELECT 1 FROM users WHERE id=uid AND password_hash IS NOT NULL)
        OR EXISTS(SELECT 1 FROM active_sessions WHERE id=sid)
        OR NOT EXISTS(SELECT 1 FROM active_sessions WHERE id=other_sid) THEN
        RAISE EXCEPTION 'account/session isolation failed';
    END IF;
    RAISE NOTICE 'PASS: sign-in method SQL predicates';
END
$test$;
ROLLBACK;
