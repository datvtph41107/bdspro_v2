-- name: GetEmailChangeRequest :one
SELECT * FROM email_change_requests WHERE session_id = $1;

-- name: UpsertEmailChangeRequest :exec
INSERT INTO email_change_requests (session_id, old_email, new_email, old_code_mac, new_code_mac, expires_at)
VALUES (sqlc.arg(session_id), sqlc.arg(old_email), sqlc.arg(new_email), sqlc.arg(old_code_mac), sqlc.arg(new_code_mac), sqlc.arg(expires_at))
ON CONFLICT (session_id) DO UPDATE SET old_email = EXCLUDED.old_email, new_email = EXCLUDED.new_email,
    old_code_mac = EXCLUDED.old_code_mac, new_code_mac = EXCLUDED.new_code_mac,
    expires_at = EXCLUDED.expires_at, attempts = 0, sent_at = statement_timestamp();

-- name: IncrementEmailChangeAttempts :exec
UPDATE email_change_requests SET attempts = attempts + 1 WHERE session_id = $1 AND attempts < 5;

-- name: DeleteUserEmailChangeRequests :exec
DELETE FROM email_change_requests WHERE session_id IN (SELECT id FROM sessions WHERE user_id = $1);

-- name: UpdateUserEmail :execrows
UPDATE users SET email = sqlc.arg(new_email), email_verified_at = statement_timestamp(),
    google_auto_link_allowed = FALSE,
    updated_at = statement_timestamp()
WHERE id = sqlc.arg(id) AND email = sqlc.arg(old_email);
