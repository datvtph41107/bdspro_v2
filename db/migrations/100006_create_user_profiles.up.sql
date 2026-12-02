CREATE TABLE user_profiles (
    user_id BIGINT PRIMARY KEY,
    occupation TEXT NOT NULL,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    bio TEXT NOT NULL DEFAULT '',
    website TEXT NOT NULL DEFAULT '',
    twitter_username TEXT NOT NULL DEFAULT '',
    github_username TEXT NOT NULL DEFAULT ''
);
