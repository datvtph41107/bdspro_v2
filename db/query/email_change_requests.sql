-- name: GetEmailChangeRequest :one
SELECT * FROM email_change_requests WHERE session_id = $1;

-- name: UpsertEmailChangeRequest :exec
INSERT INTO email_change_requests (session_id, old_email, new_email, link_hash, expires_at)
VALUES (sqlc.arg(session_id), sqlc.arg(old_email), sqlc.arg(new_email), sqlc.arg(link_hash), sqlc.arg(expires_at))
ON CONFLICT (session_id) DO UPDATE SET old_email = EXCLUDED.old_email, new_email = EXCLUDED.new_email,
    link_hash = EXCLUDED.link_hash,
    expires_at = EXCLUDED.expires_at, sent_at = statement_timestamp();

-- name: DeleteUserEmailChangeRequests :exec
DELETE FROM email_change_requests WHERE session_id IN (SELECT id FROM sessions WHERE user_id = $1);

-- name: UpdateUserEmail :execrows
WITH changed AS (
    UPDATE users SET email = sqlc.arg(new_email)::text, email_verified_at = statement_timestamp(),
    google_auto_link_allowed = FALSE,
    updated_at = statement_timestamp()
WHERE id = sqlc.arg(id)::bigint AND email = sqlc.arg(old_email)::text
    RETURNING id
)
INSERT INTO security_events (user_id, event)
SELECT id, 'email.changed' FROM changed;
