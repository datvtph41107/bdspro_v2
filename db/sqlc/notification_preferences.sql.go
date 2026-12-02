// SQLC-compatible bindings for notification_preferences.sql.
// Regenerate with make sqlc when the toolchain is available.
package db

import "context"

const listNotificationPreferences = `-- name: ListNotificationPreferences :many
SELECT user_id, topic, channel, enabled FROM notification_preferences
WHERE user_id = $1 ORDER BY topic, channel
`

func (q *Queries) ListNotificationPreferences(ctx context.Context, userID int64) ([]NotificationPreference, error) {
	rows, err := q.db.Query(ctx, listNotificationPreferences, userID)
	if err != nil { return nil, err }
	defer rows.Close()
	var items []NotificationPreference
	for rows.Next() {
		var i NotificationPreference
		if err := rows.Scan(&i.UserID, &i.Topic, &i.Channel, &i.Enabled); err != nil { return nil, err }
		items = append(items, i)
	}
	if err := rows.Err(); err != nil { return nil, err }
	return items, nil
}

const upsertNotificationPreference = `-- name: UpsertNotificationPreference :exec
INSERT INTO notification_preferences (user_id, topic, channel, enabled)
VALUES ($1,$2,$3,$4)
ON CONFLICT (user_id,topic,channel) DO UPDATE SET enabled = EXCLUDED.enabled
`

type UpsertNotificationPreferenceParams struct {
	UserID int64
	Topic string
	Channel string
	Enabled bool
}

func (q *Queries) UpsertNotificationPreference(ctx context.Context, arg UpsertNotificationPreferenceParams) error {
	_, err := q.db.Exec(ctx, upsertNotificationPreference, arg.UserID, arg.Topic, arg.Channel, arg.Enabled)
	return err
}
