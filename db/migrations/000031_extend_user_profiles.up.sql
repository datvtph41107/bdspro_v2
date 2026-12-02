ALTER TABLE user_profiles
    ADD COLUMN is_public BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN bio TEXT NOT NULL DEFAULT '' CHECK (char_length(bio) <= 140),
    ADD COLUMN website TEXT NOT NULL DEFAULT '' CHECK (char_length(website) <= 2048),
    ADD COLUMN twitter_username TEXT NOT NULL DEFAULT '' CHECK (char_length(twitter_username) <= 15),
    ADD COLUMN github_username TEXT NOT NULL DEFAULT '' CHECK (char_length(github_username) <= 39);
