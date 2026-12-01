-- Disposable lab only; synthetic hash and invalid envelope, never authenticates.
INSERT INTO user_totp_credentials(user_id,generation,secret_envelope,last_used_step)
SELECT id,decode(repeat('c1',16),'hex'),decode(repeat('c2',53),'hex'),100
FROM users WHERE email='recovery-retirement@example.invalid';
INSERT INTO totp_recovery_codes(generation,code_hash)
VALUES(decode(repeat('c1',16),'hex'),decode(repeat('c3',32),'hex'));
