-- Disposable lab; existing synthetic active credential fixture from migration 22.
INSERT INTO mfa_login_proofs(token_hash,generation,browser_hash,primary_method,stay_signed_in,transport,created_at,expires_at)
VALUES(decode(repeat('d1',32),'hex'),decode(repeat('c1',16),'hex'),decode(repeat('d2',32),'hex'),
    'password',true,'cookie',statement_timestamp(),statement_timestamp()+interval '5 minutes');
INSERT INTO mfa_verification_budgets(user_id,attempts,window_ends_at)
SELECT user_id,5,statement_timestamp()+interval '5 minutes'
FROM user_totp_credentials WHERE generation=decode(repeat('c1',16),'hex');
