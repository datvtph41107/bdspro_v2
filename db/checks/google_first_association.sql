BEGIN;
INSERT INTO users(display_name,email,password_hash,email_verified_at)
VALUES ('Legacy','google-legacy-check@gmail.com','fixture',statement_timestamp());
INSERT INTO users(display_name,email,password_hash,email_verified_at,google_auto_link_allowed)
VALUES ('Eligible','google-eligible-check@gmail.com','fixture',statement_timestamp(),TRUE);
DO $test$ BEGIN
    IF EXISTS(SELECT 1 FROM users WHERE email='google-legacy-check@gmail.com' AND google_auto_link_allowed) THEN
        RAISE EXCEPTION 'historical users became eligible';
    END IF;
    BEGIN
        UPDATE users SET email='google-eligible-check@example.invalid' WHERE email='google-eligible-check@gmail.com';
        RAISE EXCEPTION 'non-Gmail eligibility accepted';
    EXCEPTION WHEN check_violation THEN NULL; END;
    BEGIN
        UPDATE users SET password_hash=NULL WHERE email='google-eligible-check@gmail.com';
        RAISE EXCEPTION 'passwordless eligibility accepted';
    EXCEPTION WHEN check_violation THEN NULL; END;
    UPDATE users SET email='google-changed-check@example.invalid', google_auto_link_allowed=FALSE
    WHERE email='google-eligible-check@gmail.com';
    RAISE NOTICE 'PASS: Gmail eligibility constrained and historical users explicit-link only';
END $test$;
ROLLBACK;
