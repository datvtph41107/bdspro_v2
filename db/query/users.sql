-- name: CreateVerifiedUser :one
INSERT INTO users (display_name, email, password_hash, email_verified_at, username, google_auto_link_allowed)
VALUES (sqlc.arg(display_name), sqlc.arg(email), sqlc.narg(password_hash), NOW(), sqlc.narg(username), sqlc.arg(google_auto_link_allowed))
RETURNING *;

-- name: GetUserByEmail :one
SELECT * FROM users WHERE id = (SELECT id FROM users WHERE email = sqlc.arg(email)::text);

-- name: GetUserByID :one
SELECT * FROM users WHERE id = $1;

-- name: UpdateUserPassword :exec
WITH prior AS (
    SELECT id, password_hash FROM users WHERE id = sqlc.arg(id)::bigint FOR UPDATE
), changed AS (
    UPDATE users SET password_hash = sqlc.narg(password_hash)::text, updated_at = NOW()
    WHERE id IN (SELECT id FROM prior)
    RETURNING id, password_hash
)
INSERT INTO security_events (user_id, event)
SELECT changed.id, 'password.changed' FROM changed JOIN prior ON prior.id = changed.id
WHERE changed.password_hash IS DISTINCT FROM prior.password_hash;

-- name: GetUserByUsername :one
SELECT * FROM users WHERE id = (SELECT id FROM users WHERE username = sqlc.narg(username)::text);

-- name: AssignUsername :execrows
UPDATE users SET username = sqlc.narg(username), updated_at = NOW()
WHERE id = sqlc.arg(id) AND username IS NULL;

-- name: DisableGoogleAutoLink :exec
UPDATE users SET google_auto_link_allowed = FALSE WHERE id = $1;

-- name: CanRecoverGoogleAutoLink :one
-- Security events are retained for 30 days. Use a conservative 29-day
-- creation window and positive creation evidence; missing history is NOT
-- proof of no prior unlink. The caller has already verified exact Gmail.
SELECT EXISTS (
    SELECT 1 FROM users u
    WHERE u.id = sqlc.arg(user_id)::bigint
      AND u.password_hash IS NOT NULL
      AND u.email_verified_at IS NOT NULL
      AND u.created_at >= statement_timestamp() - interval '29 days'
      AND EXISTS (
          SELECT 1 FROM security_events e
          WHERE e.user_id = u.id AND e.event = 'account.created'
            AND e.occurred_at >= u.created_at
      )
      AND NOT EXISTS (
          SELECT 1 FROM security_events e
          WHERE e.user_id = u.id
            AND e.event IN ('google.linked','google.unlinked','email.changed')
      )
      AND NOT EXISTS (
          SELECT 1 FROM user_oauth_accounts o
          WHERE o.user_id = u.id AND o.provider = 'google'
      )
)::boolean AS allowed;
