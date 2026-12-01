// Provisional binding for auth_rate_limits.sql; regenerate with make sqlc locally.
package db

import "context"

const reserveAuthRateLimit = `-- name: ReserveAuthRateLimit :execrows
INSERT INTO auth_rate_limits(bucket_hash,attempts,window_ends_at)
VALUES ($1::bytea,1,statement_timestamp()+interval '15 minutes')
ON CONFLICT (bucket_hash) DO UPDATE
SET attempts=CASE WHEN auth_rate_limits.window_ends_at<=statement_timestamp() THEN 1 ELSE auth_rate_limits.attempts+1 END,
    window_ends_at=CASE WHEN auth_rate_limits.window_ends_at<=statement_timestamp() THEN statement_timestamp()+interval '15 minutes' ELSE auth_rate_limits.window_ends_at END
WHERE auth_rate_limits.window_ends_at<=statement_timestamp()
   OR auth_rate_limits.attempts<$2::integer
`

type ReserveAuthRateLimitParams struct {
	BucketHash []byte
	MaxAttempts int32
}

func (q *Queries) ReserveAuthRateLimit(ctx context.Context,arg ReserveAuthRateLimitParams) (int64,error) {
	result,err:=q.db.Exec(ctx,reserveAuthRateLimit,arg.BucketHash,arg.MaxAttempts)
	if err!=nil { return 0,err }
	return result.RowsAffected(),nil
}
