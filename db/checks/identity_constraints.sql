-- PostgreSQL integration assertions; use only a disposable database at version 9.
-- Run with psql -v ON_ERROR_STOP=1. Rows roll back; identity sequences may advance.
BEGIN;

DO $test$
DECLARE
    suffix text := txid_current()::text;
    email_a text := 'm01-a-' || suffix || '@example.invalid';
    email_b text := 'm01-b-' || suffix || '@example.invalid';
    email_pending text := 'm01-pending-' || suffix || '@example.invalid';
    subject_a text := 'm01-subject-a-' || suffix;
    subject_b text := 'm01-subject-b-' || suffix;
    user_a bigint;
    user_b bigint;
    missing_user bigint;
    violated text;
BEGIN
    INSERT INTO users (display_name, email, email_verified_at)
    VALUES ('M01 A', email_a, now()) RETURNING id INTO user_a;
    INSERT INTO users (display_name, email, email_verified_at)
    VALUES ('M01 B', email_b, now()) RETURNING id INTO user_b;

    IF EXISTS (SELECT 1 FROM users WHERE id = user_a AND password_hash IS NOT NULL) THEN
        RAISE EXCEPTION 'Google-only fixture has a password';
    END IF;

    BEGIN
        INSERT INTO users (display_name, email) VALUES ('duplicate', email_a);
        RAISE EXCEPTION 'duplicate email accepted';
    EXCEPTION WHEN unique_violation THEN
        GET STACKED DIAGNOSTICS violated = CONSTRAINT_NAME;
        IF violated <> 'users_email_unique' THEN RAISE; END IF;
    END;

    BEGIN
        INSERT INTO users (display_name, email) VALUES ('noncanonical', upper(email_a));
        RAISE EXCEPTION 'noncanonical email accepted';
    EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS violated = CONSTRAINT_NAME;
        IF violated <> 'users_email_canonical' THEN RAISE; END IF;
    END;

    INSERT INTO user_oauth_accounts (user_id, provider, provider_user_id)
    VALUES (user_a, 'google', subject_a);

    BEGIN
        INSERT INTO user_oauth_accounts (user_id, provider, provider_user_id)
        VALUES (user_b, 'google', subject_a);
        RAISE EXCEPTION 'duplicate Google subject accepted';
    EXCEPTION WHEN unique_violation THEN
        GET STACKED DIAGNOSTICS violated = CONSTRAINT_NAME;
        IF violated <> 'user_oauth_accounts_subject_unique' THEN RAISE; END IF;
    END;

    BEGIN
        INSERT INTO user_oauth_accounts (user_id, provider, provider_user_id)
        VALUES (user_a, 'google', subject_b);
        RAISE EXCEPTION 'second Google mapping accepted';
    EXCEPTION WHEN unique_violation THEN
        GET STACKED DIAGNOSTICS violated = CONSTRAINT_NAME;
        IF violated <> 'user_oauth_accounts_provider_unique' THEN RAISE; END IF;
    END;

    SELECT -1 INTO missing_user;
    WHILE EXISTS (SELECT 1 FROM users WHERE id = missing_user) LOOP
        missing_user := missing_user - 1;
    END LOOP;
    BEGIN
        INSERT INTO user_oauth_accounts (user_id, provider, provider_user_id)
        VALUES (missing_user, 'google', subject_b);
        RAISE EXCEPTION 'orphan mapping accepted';
    EXCEPTION WHEN foreign_key_violation THEN
        GET STACKED DIAGNOSTICS violated = CONSTRAINT_NAME;
        IF violated <> 'user_oauth_accounts_user_fk' THEN RAISE; END IF;
    END;

    BEGIN
        DELETE FROM users WHERE id = user_a;
        RAISE EXCEPTION 'implicit identity deletion accepted';
    EXCEPTION WHEN foreign_key_violation THEN
        GET STACKED DIAGNOSTICS violated = CONSTRAINT_NAME;
        IF violated <> 'user_oauth_accounts_user_fk' THEN RAISE; END IF;
    END;

    INSERT INTO email_verifications (email, display_name, password_hash, browser_hash, code_mac, expires_at, sent_at)
    VALUES (email_pending, 'M01 pending', 'synthetic-not-a-password-hash', decode(repeat('00',32),'hex'),
            decode(repeat('01',32),'hex'), now() + interval '5 minutes', now());
    BEGIN
        INSERT INTO email_verifications (email, display_name, password_hash, browser_hash, code_mac, expires_at, sent_at)
        VALUES (email_pending, 'duplicate', 'synthetic-not-a-password-hash', decode(repeat('00',32),'hex'),
                decode(repeat('01',32),'hex'), now() + interval '5 minutes', now());
        RAISE EXCEPTION 'duplicate pending registration accepted';
    EXCEPTION WHEN unique_violation THEN
        GET STACKED DIAGNOSTICS violated = CONSTRAINT_NAME;
        IF violated <> 'email_verifications_email_unique' THEN RAISE; END IF;
    END;

    BEGIN
        INSERT INTO email_verifications (email, display_name, password_hash, browser_hash, code_mac, expires_at, sent_at)
        VALUES (upper(email_pending), 'noncanonical', 'synthetic-not-a-password-hash', decode(repeat('00',32),'hex'),
                decode(repeat('01',32),'hex'), now() + interval '5 minutes', now());
        RAISE EXCEPTION 'noncanonical pending email accepted';
    EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS violated = CONSTRAINT_NAME;
        IF violated <> 'email_verifications_email_canonical' THEN RAISE; END IF;
    END;

    RAISE NOTICE 'PASS: identity constraint assertions';
END
$test$;

ROLLBACK;
