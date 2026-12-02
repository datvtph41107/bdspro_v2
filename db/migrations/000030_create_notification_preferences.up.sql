CREATE TABLE notification_preferences (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    topic TEXT NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('email','inApp')),
    enabled BOOLEAN NOT NULL,
    PRIMARY KEY (user_id,topic,channel)
);
