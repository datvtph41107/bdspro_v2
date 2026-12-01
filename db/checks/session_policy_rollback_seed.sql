-- Disposable lab after version 15, retaining v13 fixture.
BEGIN;
INSERT INTO users(display_name,email,email_verified_at)
VALUES ('Policy rollback lab','policy-rollback@example.invalid',statement_timestamp());
INSERT INTO sessions(user_id,token_hash,created_at,authenticated_at,last_seen_at,expires_at,idle_expires_at,session_mode)
SELECT id,decode(repeat('b1',32),'hex'),statement_timestamp(),statement_timestamp(),statement_timestamp(),
    statement_timestamp()+interval '12 hours',statement_timestamp()+interval '30 minutes','short'
FROM users WHERE email='policy-rollback@example.invalid';
INSERT INTO sessions(user_id,token_hash,created_at,authenticated_at,last_seen_at,expires_at,idle_expires_at,session_mode)
SELECT id,decode(repeat('b2',32),'hex'),statement_timestamp()-interval '1 hour',statement_timestamp()-interval '1 hour',statement_timestamp()-interval '1 hour',
    statement_timestamp()+interval '11 hours',statement_timestamp()-interval '30 minutes','short'
FROM users WHERE email='policy-rollback@example.invalid';
DO $test$ BEGIN
    IF NOT EXISTS(SELECT 1 FROM active_sessions WHERE token_hash=decode(repeat('b1',32),'hex'))
        OR EXISTS(SELECT 1 FROM active_sessions WHERE token_hash=decode(repeat('b2',32),'hex')) THEN
        RAISE EXCEPTION 'unexpected short-session fixture validity';
    END IF;
END $test$;
COMMIT;
