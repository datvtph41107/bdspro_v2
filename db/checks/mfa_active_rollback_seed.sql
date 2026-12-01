-- Disposable lab only. Invalid encrypted data is intentional; no runtime reads.
INSERT INTO user_totp_credentials(user_id,generation,secret_envelope,last_used_step)
SELECT id,decode(repeat('b1',16),'hex'),decode(repeat('b2',53),'hex'),100
FROM users WHERE email='recovery-retirement@example.invalid';
DO $test$ BEGIN
    IF (SELECT count(*) FROM user_totp_credentials) <> 1 THEN
        RAISE EXCEPTION 'active downgrade fixture missing';
    END IF;
END $test$;
