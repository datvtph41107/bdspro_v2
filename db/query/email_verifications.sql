-- name: GetEmailVerification :one
SELECT * FROM email_verifications WHERE email = $1;

-- name: DeleteEmailVerification :exec
DELETE FROM email_verifications WHERE email = $1;

-- name: CreateEmailVerification :exec
INSERT INTO email_verifications (email, display_name, password_hash, browser_hash, code_mac, expires_at, sent_at, link_hash, username)
VALUES (sqlc.arg(email), sqlc.arg(display_name), sqlc.arg(password_hash), sqlc.arg(browser_hash), sqlc.arg(code_mac), sqlc.arg(expires_at), NOW(), sqlc.arg(link_hash), sqlc.narg(username));

-- name: RenewEmailVerification :exec
UPDATE email_verifications SET code_mac = sqlc.arg(code_mac), link_hash = sqlc.arg(link_hash), attempts = 0, expires_at = sqlc.arg(expires_at), sent_at = NOW()
WHERE email = sqlc.arg(email) AND verified_user_id IS NULL;

-- name: IncrementEmailVerificationAttempts :exec
UPDATE email_verifications SET attempts = attempts + 1 WHERE email = $1;

-- name: CompleteEmailVerification :execrows
UPDATE email_verifications
SET verified_user_id = sqlc.arg(verified_user_id), password_hash = '', display_name = '',
    code_mac = ''::bytea, link_hash = NULL, username = NULL, attempts = 0, expires_at = sqlc.arg(expires_at)
WHERE email = sqlc.arg(email) AND verified_user_id IS NULL;

