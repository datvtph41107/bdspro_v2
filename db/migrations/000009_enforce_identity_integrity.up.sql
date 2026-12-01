-- M01.1: one atomic change across the identity boundary.
-- Do not normalize, merge or delete existing data automatically.
BEGIN;

ALTER TABLE users
    ADD CONSTRAINT users_email_canonical CHECK (email <> '' AND email = lower(btrim(email))),
    ADD CONSTRAINT users_email_unique UNIQUE (email);

ALTER TABLE user_oauth_accounts
    ADD CONSTRAINT user_oauth_accounts_subject_unique UNIQUE (provider, provider_user_id),
    ADD CONSTRAINT user_oauth_accounts_provider_unique UNIQUE (user_id, provider),
    ADD CONSTRAINT user_oauth_accounts_user_fk FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT;

ALTER TABLE email_verifications
    ADD CONSTRAINT email_verifications_email_canonical CHECK (email <> '' AND email = lower(btrim(email))),
    ADD CONSTRAINT email_verifications_email_unique UNIQUE (email);

COMMIT;
