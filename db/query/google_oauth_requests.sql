-- name: CreateGoogleOAuthRequest :exec
INSERT INTO google_oauth_requests (state_hash, browser_hash, code_verifier, intent, session_hash, expires_at, stay_signed_in)
VALUES (sqlc.arg(state_hash), sqlc.arg(browser_hash), sqlc.arg(code_verifier), sqlc.arg(intent), sqlc.narg(session_hash), sqlc.arg(expires_at), sqlc.arg(stay_signed_in));

-- name: ConsumeGoogleOAuthRequest :one
DELETE FROM google_oauth_requests
WHERE state_hash = sqlc.arg(state_hash) AND browser_hash = sqlc.arg(browser_hash) AND expires_at > NOW()
RETURNING *;

-- name: DeleteExpiredGoogleOAuthRequests :exec
DELETE FROM google_oauth_requests WHERE expires_at <= NOW();
