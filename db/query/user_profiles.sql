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

-- name: GetProfileSnapshot :one
-- One statement snapshot: no password hash, credential or token in the result.
SELECT u.id AS user_id, COALESCE(u.username, '')::text AS username,
    u.display_name, u.email, (u.email_verified_at IS NOT NULL)::boolean AS email_verified,
    (u.password_hash IS NOT NULL)::boolean AS has_password,
    s.id AS session_id, s.auth_method, s.second_factor, s.idle_timeout_seconds,
    s.session_mode, s.user_agent, s.created_at, s.authenticated_at, s.last_seen_at,
    s.idle_expires_at, s.expires_at,
    COALESCE(p.occupation, '')::text AS occupation,
    (p.user_id IS NOT NULL)::boolean AS onboarding_completed,
    COALESCE(p.is_public, FALSE)::boolean AS is_public,
    COALESCE(p.bio, '')::text AS bio,
    COALESCE(p.website, '')::text AS website,
    COALESCE(p.twitter_username, '')::text AS twitter_username,
    COALESCE(p.github_username, '')::text AS github_username
FROM sessions s JOIN users u ON u.id = s.user_id
LEFT JOIN user_profiles p ON p.user_id = u.id
WHERE s.id = (SELECT id FROM sessions WHERE token_hash = sqlc.arg(token_hash)::bytea)
  AND s.revoked_at IS NULL
  AND s.expires_at > statement_timestamp()
  AND s.idle_expires_at > statement_timestamp()
  AND u.email_verified_at IS NOT NULL;
