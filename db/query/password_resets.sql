-- name: GetPasswordReset :one
SELECT * FROM password_resets WHERE user_id = $1;

-- name: DeletePasswordReset :exec
DELETE FROM password_resets WHERE user_id = $1;

-- name: CreatePasswordReset :exec
INSERT INTO password_resets (user_id, browser_hash, code_mac, expires_at, sent_at)
VALUES (sqlc.arg(user_id), sqlc.arg(browser_hash), sqlc.arg(code_mac), sqlc.arg(expires_at), NOW());

-- name: IncrementPasswordResetAttempts :exec
UPDATE password_resets SET attempts = attempts + 1 WHERE user_id = $1;

-- name: VerifyPasswordReset :exec
UPDATE password_resets SET reset_hash = sqlc.narg(reset_hash), expires_at = sqlc.arg(expires_at)
WHERE user_id = sqlc.arg(user_id);

-- name: RenewPasswordReset :exec
UPDATE password_resets
SET code_mac = sqlc.arg(code_mac), attempts = 0,
    expires_at = sqlc.arg(expires_at), sent_at = NOW()
WHERE user_id = sqlc.arg(user_id) AND reset_hash IS NULL;
