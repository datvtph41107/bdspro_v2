-- Disposable gate only, clean version 13. Intentionally commit fixtures
-- across migration boundaries; never run on a working database.
BEGIN;
DO $test$
DECLARE
    uid bigint;
    stamp timestamptz := statement_timestamp();
BEGIN
    IF NOT EXISTS (SELECT 1 FROM schema_migrations WHERE version=13 AND NOT dirty)
       OR EXISTS (SELECT 1 FROM users) THEN
        RAISE EXCEPTION 'rollback seed requires clean empty version-13 lab';
    END IF;
    INSERT INTO users(display_name,email,email_verified_at)
    VALUES ('Rollback lab','rollback-lab@example.invalid',stamp) RETURNING id INTO uid;
    INSERT INTO sessions(user_id,token_hash,created_at,expires_at,authenticated_at,last_seen_at,idle_expires_at,revoked_at,revoke_reason)
    VALUES
      (uid,decode(repeat('a1',32),'hex'),stamp-interval '1 hour',stamp+interval '7 days',stamp-interval '1 hour',stamp,stamp+interval '24 hours',NULL,''),
      (uid,decode(repeat('a2',32),'hex'),stamp-interval '1 hour',stamp+interval '7 days',stamp-interval '1 hour',stamp,stamp+interval '24 hours',stamp-interval '1 minute','logout'),
      (uid,decode(repeat('a3',32),'hex'),stamp-interval '2 days',stamp+interval '7 days',stamp-interval '2 days',stamp-interval '2 days',stamp-interval '1 day',NULL,''),
      (uid,decode(repeat('a4',32),'hex'),stamp-interval '7 days',stamp-interval '1 hour',stamp-interval '7 days',stamp-interval '2 days',stamp-interval '1 hour',NULL,'');
    IF (SELECT count(*) FROM active_sessions WHERE user_id=uid) <> 1
       OR NOT EXISTS (SELECT 1 FROM active_sessions WHERE token_hash=decode(repeat('a1',32),'hex')) THEN
        RAISE EXCEPTION 'unexpected seed validity';
    END IF;
    RAISE NOTICE 'PASS: rollback fixture baseline (one active, three invalid)';
END
$test$;
COMMIT;
