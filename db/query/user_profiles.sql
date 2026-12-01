-- name: GetUserProfile :one
SELECT * FROM user_profiles WHERE user_id = $1;

-- name: UpsertUserProfile :exec
INSERT INTO user_profiles (user_id, occupation)
VALUES (sqlc.arg(user_id), sqlc.arg(occupation))
ON CONFLICT (user_id) DO UPDATE SET occupation = EXCLUDED.occupation;

-- name: UpdateUserDisplayName :exec
UPDATE users SET display_name = sqlc.arg(display_name), updated_at = NOW()
WHERE id = sqlc.arg(id);
