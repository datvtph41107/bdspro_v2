-- Run only in the disposable auth lab; synthetic envelope is never decrypted.
INSERT INTO pending_totp_enrollments(session_id,generation,secret_envelope,created_at,expires_at)
SELECT s.id,decode(repeat('a1',16),'hex'),decode(repeat('a2',53),'hex'),
    statement_timestamp(),statement_timestamp()+interval '5 minutes'
FROM sessions s JOIN users u ON u.id=s.user_id
WHERE u.email='recovery-retirement@example.invalid';
DO $test$ BEGIN
    IF (SELECT count(*) FROM pending_totp_enrollments) <> 1 THEN
        RAISE EXCEPTION 'pending enrollment fixture missing';
    END IF;
    RAISE NOTICE 'PASS: pending enrollment fixture stored before downgrade';
END $test$;
