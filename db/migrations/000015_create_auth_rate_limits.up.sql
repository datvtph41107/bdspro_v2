CREATE TABLE auth_rate_limits (
    bucket_hash BYTEA PRIMARY KEY,
    attempts INTEGER NOT NULL,
    window_ends_at TIMESTAMPTZ NOT NULL
);
