-- name: GetUserProfile :one
SELECT * FROM user_profiles WHERE user_id = $1;

-- name: UpsertUserProfile :exec
INSERT INTO user_profiles (user_id, occupation)
VALUES (sqlc.arg(user_id), sqlc.arg(occupation))
ON CONFLICT (user_id) DO UPDATE SET occupation = EXCLUDED.occupation;

-- name: UpdateUserDisplayName :exec
UPDATE users SET display_name = sqlc.arg(display_name), updated_at = NOW()
WHERE id = sqlc.arg(id);

-- name: UpdateProfileDetails :exec
UPDATE user_profiles SET is_public = sqlc.arg(is_public), bio = sqlc.arg(bio),
    website = sqlc.arg(website), twitter_username = sqlc.arg(twitter_username),
    github_username = sqlc.arg(github_username)
WHERE user_id = sqlc.arg(user_id);

-- name: GetPublicProfile :one
SELECT u.username::text AS username, u.display_name, p.bio, p.website, p.twitter_username, p.github_username
FROM user_profiles p JOIN users u ON u.id=p.user_id
WHERE p.is_public AND u.id = (SELECT id FROM users WHERE username = sqlc.arg(username)::text) AND u.email_verified_at IS NOT NULL;
