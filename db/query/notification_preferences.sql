-- name: ListNotificationPreferences :many
SELECT user_id, topic, channel, enabled FROM notification_preferences
WHERE user_id = $1 ORDER BY topic, channel;

-- name: UpsertNotificationPreference :exec
INSERT INTO notification_preferences (user_id, topic, channel, enabled)
VALUES ($1,$2,$3,$4)
ON CONFLICT (user_id,topic,channel) DO UPDATE SET enabled = EXCLUDED.enabled;
