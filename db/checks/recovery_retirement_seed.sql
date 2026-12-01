-- Disposable lab at version 18. Retain actual rows across 18 -> 19 -> 18 -> 19.
BEGIN;
INSERT INTO users(display_name,email,username,password_hash,email_verified_at)
VALUES ('Recovery retirement','recovery-retirement@example.invalid','recovery_retirement','synthetic-fixture',statement_timestamp());
INSERT INTO password_resets(user_id,browser_hash,code_mac,expires_at,sent_at,reset_hash)
SELECT id,decode(repeat('e1',32),'hex'),decode(repeat('e2',32),'hex'),statement_timestamp()+interval '5 minutes',statement_timestamp(),decode(repeat('e3',32),'hex')
FROM users WHERE email='recovery-retirement@example.invalid';
INSERT INTO password_reset_links(user_id,token_hash,sent_at,expires_at)
SELECT id,decode(repeat('e4',32),'hex'),statement_timestamp(),statement_timestamp()+interval '30 minutes'
FROM users WHERE email='recovery-retirement@example.invalid';
INSERT INTO sessions(user_id,token_hash,created_at,authenticated_at,last_seen_at,expires_at,idle_expires_at,session_mode)
SELECT id,decode(repeat('e5',32),'hex'),statement_timestamp(),statement_timestamp(),statement_timestamp(),statement_timestamp()+interval '12 hours',statement_timestamp()+interval '30 minutes','short'
FROM users WHERE email='recovery-retirement@example.invalid';
INSERT INTO email_verifications(email,display_name,password_hash,browser_hash,code_mac,link_hash,expires_at,sent_at,username)
VALUES('recovery-retirement-pending@example.invalid','Pending registration','synthetic-fixture',decode(repeat('e6',32),'hex'),decode(repeat('e7',32),'hex'),decode(repeat('e8',32),'hex'),statement_timestamp()+interval '10 minutes',statement_timestamp(),'recovery_pending');
COMMIT;
