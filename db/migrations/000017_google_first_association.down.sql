BEGIN;
-- Older runtime never auto-links. A future re-upgrade defaults false again.
ALTER TABLE users DROP CONSTRAINT users_google_auto_link_eligible,
    DROP COLUMN google_auto_link_allowed;
COMMIT;
