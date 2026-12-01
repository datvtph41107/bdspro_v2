BEGIN;
-- Historical users remain conservative: prior unlink intent cannot reliably
-- be inferred from session retention or absence of a provider mapping.
ALTER TABLE users ADD COLUMN google_auto_link_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    ADD CONSTRAINT users_google_auto_link_eligible CHECK (
        NOT google_auto_link_allowed OR (
            email_verified_at IS NOT NULL AND password_hash IS NOT NULL
            AND right(email,10) = '@gmail.com'
        )
    );
COMMIT;
