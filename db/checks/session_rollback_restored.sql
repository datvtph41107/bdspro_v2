-- Disposable gate after upgrade 9 -> 13. Session IDs may be regenerated.
DO $test$
DECLARE uid bigint;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM schema_migrations WHERE version=13 AND NOT dirty) THEN
        RAISE EXCEPTION 'expected clean schema version 13';
    END IF;
    SELECT id INTO STRICT uid FROM users WHERE email='rollback-lab@example.invalid';
    IF (SELECT count(*) FROM sessions WHERE user_id=uid) <> 4 THEN
        RAISE EXCEPTION 'session rows not retained across upgrade';
    END IF;
    IF (SELECT count(*) FROM active_sessions WHERE user_id=uid) <> 1
       OR NOT EXISTS (SELECT 1 FROM active_sessions WHERE user_id=uid AND token_hash=decode(repeat('a1',32),'hex')) THEN
        RAISE EXCEPTION 'upgrade resurrected invalid credential or invalidated fresh control';
    END IF;
    RAISE NOTICE 'PASS: restored validity after upgrade (one active, three invalid)';
END
$test$;
