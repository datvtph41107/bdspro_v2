BEGIN;
INSERT INTO users(display_name,email,username) VALUES ('Same name','username-one@example.invalid','username_one'),('Same name','username-two@example.invalid',NULL);
DO $test$ BEGIN
    BEGIN
        UPDATE users SET username='username_one' WHERE email='username-two@example.invalid';
        RAISE EXCEPTION 'duplicate username accepted';
    EXCEPTION WHEN unique_violation THEN NULL; END;
    BEGIN
        UPDATE users SET username='Username_Two' WHERE email='username-two@example.invalid';
        RAISE EXCEPTION 'noncanonical username accepted';
    EXCEPTION WHEN check_violation THEN NULL; END;
    IF NOT EXISTS (SELECT 1 FROM users WHERE email='username-two@example.invalid' AND username IS NULL) THEN
        RAISE EXCEPTION 'legacy username not nullable';
    END IF;
    RAISE NOTICE 'PASS: username uniqueness, canonical form and legacy compatibility';
END $test$;
ROLLBACK;
