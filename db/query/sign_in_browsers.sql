-- name: RecordSignInBrowser :one
-- Only committed, still-active sessions may register recognition metadata.
-- A 24-hour first-sign-in grace applies only without prior retained evidence.
WITH state AS MATERIALIZED (
    SELECT u.id AS user_id,
        EXISTS (
            SELECT 1 FROM user_sign_in_browsers b
            WHERE b.user_id=u.id AND b.browser_hash=sqlc.narg(browser_hash)::bytea
              AND b.last_seen_at>statement_timestamp()-interval '90 days'
        ) AS known,
        (
            u.created_at<statement_timestamp()-interval '24 hours'
            OR EXISTS (SELECT 1 FROM sessions prior WHERE prior.user_id=u.id AND prior.id<s.id)
            OR EXISTS (SELECT 1 FROM user_sign_in_browsers b WHERE b.user_id=u.id)
        ) AS prior_sign_in
    FROM users u JOIN sessions s ON s.user_id=u.id
    WHERE u.id=sqlc.arg(user_id)::bigint AND s.id=sqlc.arg(session_id)::bigint
      AND u.email=sqlc.arg(email)::text AND u.email_verified_at IS NOT NULL
      AND s.revoked_at IS NULL AND s.expires_at>statement_timestamp()
      AND s.idle_expires_at>statement_timestamp()
), remembered AS (
    INSERT INTO user_sign_in_browsers(user_id,browser_hash,last_seen_at)
    SELECT user_id,sqlc.narg(browser_hash)::bytea,statement_timestamp()
    FROM state WHERE sqlc.narg(browser_hash)::bytea IS NOT NULL
    ON CONFLICT (user_id,browser_hash) DO UPDATE SET last_seen_at=EXCLUDED.last_seen_at
)
SELECT (prior_sign_in AND NOT known)::boolean AS notify FROM state;

-- name: DeleteSignInBrowsers :exec
DELETE FROM user_sign_in_browsers WHERE user_id=$1;

-- name: PurgeSignInBrowsers :execrows
DELETE FROM user_sign_in_browsers
WHERE (user_id,browser_hash) IN (
    SELECT user_id,browser_hash FROM user_sign_in_browsers
    WHERE last_seen_at<=statement_timestamp()-interval '90 days'
    ORDER BY last_seen_at LIMIT 500 FOR UPDATE SKIP LOCKED
);
