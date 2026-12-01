-- name: ReserveAuthRateLimit :execrows
INSERT INTO auth_rate_limits(bucket_hash,attempts,window_ends_at)
VALUES (sqlc.arg(bucket_hash)::bytea,1,statement_timestamp()+interval '15 minutes')
ON CONFLICT (bucket_hash) DO UPDATE
SET attempts=CASE WHEN auth_rate_limits.window_ends_at<=statement_timestamp() THEN 1 ELSE auth_rate_limits.attempts+1 END,
    window_ends_at=CASE WHEN auth_rate_limits.window_ends_at<=statement_timestamp() THEN statement_timestamp()+interval '15 minutes' ELSE auth_rate_limits.window_ends_at END
WHERE auth_rate_limits.window_ends_at<=statement_timestamp()
   OR auth_rate_limits.attempts<sqlc.arg(max_attempts)::integer;
