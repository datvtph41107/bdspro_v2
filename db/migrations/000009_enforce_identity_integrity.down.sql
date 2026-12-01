BEGIN;

ALTER TABLE email_verifications
    DROP CONSTRAINT email_verifications_email_unique,
    DROP CONSTRAINT email_verifications_email_canonical;

ALTER TABLE user_oauth_accounts
    DROP CONSTRAINT user_oauth_accounts_user_fk,
    DROP CONSTRAINT user_oauth_accounts_provider_unique,
    DROP CONSTRAINT user_oauth_accounts_subject_unique;

ALTER TABLE users
    DROP CONSTRAINT users_email_unique,
    DROP CONSTRAINT users_email_canonical;

COMMIT;
