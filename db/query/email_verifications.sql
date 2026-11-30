-- name: GetEmailVerification :one
SELECT * FROM email_verifications WHERE email = $1;

-- name: DeleteEmailVerification :exec
DELETE FROM email_verifications WHERE email = $1;

-- name: CreateEmailVerification :exec
INSERT INTO email_verifications (email, display_name, password_hash, browser_hash, code_mac, expires_at, sent_at)
VALUES (sqlc.arg(email), sqlc.arg(display_name), sqlc.arg(password_hash), sqlc.arg(browser_hash), sqlc.arg(code_mac), sqlc.arg(expires_at), NOW());

-- name: RenewEmailVerification :exec
UPDATE email_verifications SET code_mac = sqlc.arg(code_mac), attempts = 0, expires_at = sqlc.arg(expires_at), sent_at = NOW()
WHERE email = sqlc.arg(email);

-- name: IncrementEmailVerificationAttempts :exec
UPDATE email_verifications SET attempts = attempts + 1 WHERE email = $1;
