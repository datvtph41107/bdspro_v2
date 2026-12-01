-- name: GetUserTOTPCredential :one
SELECT * FROM user_totp_credentials WHERE user_id = $1;

-- name: ConsumeTOTPStep :execrows
-- Caller must verify the code and the credential generation under the
-- canonical identity lock. Consume and the protected action commit together.
UPDATE user_totp_credentials
SET last_used_step = sqlc.arg(step)::bigint
WHERE user_id = sqlc.arg(user_id)::bigint
  AND generation = sqlc.arg(generation)::bytea
  AND last_used_step < sqlc.arg(step)::bigint;
