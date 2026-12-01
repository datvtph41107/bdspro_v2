-- name: ReserveMFAVerificationAttempt :execrows
-- Reserve in a committed transaction BEFORE evaluating a factor. A failed
-- factor or failed protected action must not roll back its rate-limit cost.
-- Caller identifies user from a valid, bound proof, not client-supplied ID.
-- Proof and identity must be checked again in the protected transaction.
INSERT INTO mfa_verification_budgets(user_id,attempts,window_ends_at)
SELECT c.user_id,1,statement_timestamp()+interval '5 minutes'
FROM user_totp_credentials c
WHERE c.user_id=sqlc.arg(user_id)::bigint
  AND c.generation=sqlc.arg(generation)::bytea
ON CONFLICT (user_id) DO UPDATE
SET attempts=CASE
        WHEN mfa_verification_budgets.window_ends_at<=statement_timestamp() THEN 1
        ELSE mfa_verification_budgets.attempts+1 END,
    window_ends_at=CASE
        WHEN mfa_verification_budgets.window_ends_at<=statement_timestamp()
        THEN statement_timestamp()+interval '5 minutes'
        ELSE mfa_verification_budgets.window_ends_at END
WHERE mfa_verification_budgets.window_ends_at<=statement_timestamp()
   OR mfa_verification_budgets.attempts<5;
