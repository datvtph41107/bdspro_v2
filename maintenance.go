package main

import (
	"context"
	"log"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Expiry is enforced by auth queries even when retention maintenance is stopped.
// Each operation owns one bounded batch; session removal includes its dependents.
func runMaintenance(ctx context.Context, pool *pgxpool.Pool, timeout time.Duration) {
	q := db.New(pool)
	cleanup := []struct {
		name string
		run  func(context.Context) (int64, error)
	}{
		{"PurgeSecurityEvents", q.PurgeSecurityEvents},
		{"PurgeWorkspaceInvitations", q.PurgeWorkspaceInvitations},
		{"PurgeAccountDeletionGuards", q.PurgeAccountDeletionGuards},
		{"PurgeEmailVerifications", q.PurgeEmailVerifications},
		{"PurgeGoogleOAuthRequests", q.PurgeGoogleOAuthRequests},
		{"PurgePasswordResetLinks", q.PurgePasswordResetLinks},
		{"PurgeReauthenticationProofs", q.PurgeReauthenticationProofs},
		{"PurgeEmailChangeRequests", q.PurgeEmailChangeRequests},
		{"PurgePendingTOTPEnrollments", q.PurgePendingTOTPEnrollments},
		{"PurgeMFALoginProofs", q.PurgeMFALoginProofs},
		{"PurgeMFAVerificationBudgets", q.PurgeMFAVerificationBudgets},
		{"PurgeAuthRateLimits", q.PurgeAuthRateLimits},
		{"PurgeSignInBrowsers", q.PurgeSignInBrowsers},
		{"PurgeSessions", q.PurgeSessions},
	}
	ticker := time.NewTicker(5 * time.Minute)
	defer ticker.Stop()
	for {
		var removed int64
		for _, op := range cleanup {
			if ctx.Err() != nil {
				return
			}
			queryCtx, cancel := context.WithTimeout(ctx, timeout)
			n, err := op.run(queryCtx)
			cancel()
			if err != nil {
				if ctx.Err() != nil {
					return
				}
				log.Printf("auth cleanup operation=%s failed: %v", op.name, databaseError(err))
				continue
			}
			removed += n
		}
		if removed > 0 {
			log.Printf("auth cleanup removed=%d", removed)
		}
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}
