-- Disposable gate after downgrade 13 -> 9. Legacy validity has only expires_at.
DO $test$
DECLARE uid bigint;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM schema_migrations WHERE version=9 AND NOT dirty) THEN
        RAISE EXCEPTION 'expected clean schema version 9';
    END IF;
    SELECT id INTO STRICT uid FROM users WHERE email='rollback-lab@example.invalid';
    IF (SELECT count(*) FROM sessions WHERE user_id=uid) <> 4 THEN
        RAISE EXCEPTION 'session rows not retained across downgrade';
    END IF;
    IF (SELECT count(*) FROM sessions WHERE user_id=uid AND expires_at>statement_timestamp()) <> 1
       OR NOT EXISTS (SELECT 1 FROM sessions WHERE user_id=uid AND token_hash=decode(repeat('a1',32),'hex') AND expires_at>statement_timestamp()) THEN
        RAISE EXCEPTION 'downgrade resurrected invalid credential or invalidated fresh control';
    END IF;
    RAISE NOTICE 'PASS: legacy validity after downgrade (one active, three invalid)';
END
$test$;
