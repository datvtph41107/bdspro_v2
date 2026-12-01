BEGIN;
-- Do not invent usernames from display names or email local parts.
ALTER TABLE users ADD COLUMN username TEXT,
    ADD CONSTRAINT users_username_format CHECK (username IS NULL OR username COLLATE "C" ~ '^[a-z0-9][a-z0-9_]{2,31}$'),
    ADD CONSTRAINT users_username_unique UNIQUE (username);
ALTER TABLE email_verifications ADD COLUMN username TEXT,
    ADD CONSTRAINT email_verifications_username_format CHECK (username IS NULL OR (verified_user_id IS NULL AND username COLLATE "C" ~ '^[a-z0-9][a-z0-9_]{2,31}$'));
COMMIT;
