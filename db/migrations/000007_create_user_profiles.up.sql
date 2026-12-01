CREATE TABLE user_profiles (
    user_id BIGINT PRIMARY KEY,
    occupation TEXT NOT NULL,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
