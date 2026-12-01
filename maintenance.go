package main

import (
	"context"
	"log"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Constant SQL only: no request input reaches these maintenance statements.
// Expiry is enforced by auth queries even if maintenance is stopped.
var cleanupStatements = []string{
	"DELETE FROM security_events WHERE ctid IN (SELECT ctid FROM security_events WHERE occurred_at<statement_timestamp()-interval '30 days' ORDER BY occurred_at LIMIT 500 FOR UPDATE SKIP LOCKED)",
	"DELETE FROM workspace_invitations WHERE ctid IN (SELECT ctid FROM workspace_invitations WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED)",
	"DELETE FROM account_deletion_guards WHERE ctid IN (SELECT ctid FROM account_deletion_guards WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED)",
	"DELETE FROM email_verifications WHERE ctid IN (SELECT ctid FROM email_verifications WHERE (verified_user_id IS NOT NULL AND expires_at<=statement_timestamp()) OR (verified_user_id IS NULL AND sent_at<=statement_timestamp()-interval '24 hours') ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED)",
	"DELETE FROM google_oauth_requests WHERE ctid IN (SELECT ctid FROM google_oauth_requests WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED)",
	"DELETE FROM password_reset_links WHERE ctid IN (SELECT ctid FROM password_reset_links WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED)",
	"DELETE FROM reauthentication_proofs WHERE ctid IN (SELECT ctid FROM reauthentication_proofs WHERE expires_at<=statement_timestamp() OR session_id NOT IN (SELECT id FROM active_sessions) LIMIT 500 FOR UPDATE SKIP LOCKED)",
	"DELETE FROM email_change_requests WHERE ctid IN (SELECT ctid FROM email_change_requests WHERE expires_at<=statement_timestamp() OR session_id NOT IN (SELECT id FROM active_sessions) LIMIT 500 FOR UPDATE SKIP LOCKED)",
	"DELETE FROM pending_totp_enrollments WHERE ctid IN (SELECT ctid FROM pending_totp_enrollments WHERE expires_at<=statement_timestamp() OR session_id NOT IN (SELECT id FROM active_sessions) LIMIT 500 FOR UPDATE SKIP LOCKED)",
	"DELETE FROM mfa_login_proofs WHERE ctid IN (SELECT ctid FROM mfa_login_proofs WHERE expires_at<=statement_timestamp() ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED)",
	"DELETE FROM mfa_verification_budgets WHERE ctid IN (SELECT ctid FROM mfa_verification_budgets WHERE window_ends_at<=statement_timestamp() LIMIT 500 FOR UPDATE SKIP LOCKED)",
	"DELETE FROM auth_rate_limits WHERE ctid IN (SELECT ctid FROM auth_rate_limits WHERE window_ends_at<=statement_timestamp() ORDER BY window_ends_at LIMIT 500 FOR UPDATE SKIP LOCKED)",
	"DELETE FROM sessions WHERE ctid IN (SELECT ctid FROM sessions WHERE expires_at<statement_timestamp()-interval '30 days' OR idle_expires_at<statement_timestamp()-interval '30 days' OR revoked_at<statement_timestamp()-interval '30 days' LIMIT 500 FOR UPDATE SKIP LOCKED)",
}

func runMaintenance(ctx context.Context,pool *pgxpool.Pool,timeout time.Duration) {
	ticker:=time.NewTicker(5*time.Minute)
	defer ticker.Stop()
	for {
		var removed int64
		for _,stmt:=range cleanupStatements {
			if ctx.Err()!=nil {return}
			queryCtx,cancel:=context.WithTimeout(ctx,timeout)
			tag,err:=pool.Exec(queryCtx,stmt)
			cancel()
			if err!=nil { log.Printf("auth cleanup failed: %v",databaseError(err));continue }
			removed+=tag.RowsAffected()
		}
		if removed>0 {log.Printf("auth cleanup removed=%d",removed)}
		select {case <-ctx.Done():return;case <-ticker.C:}
	}
}
