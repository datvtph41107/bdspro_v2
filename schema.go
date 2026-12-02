package main

import (
	"context"
	"embed"
	"fmt"
	"io/fs"
	"strconv"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
)

// The binary's schema contract comes from the migration files it was built with.
// Do not run migrations automatically from an HTTP process.
//go:embed db/migrations/*.up.sql
var schemaFiles embed.FS

func expectedSchemaVersion() (int64, error) {
	names, err := fs.Glob(schemaFiles, "db/migrations/*.up.sql")
	if err != nil {
		return 0, err
	}
	var latest int64
	for _, name := range names {
		_, file, _ := strings.Cut(name, "db/migrations/")
		prefix, _, ok := strings.Cut(file, "_")
		version, err := strconv.ParseInt(prefix, 10, 64)
		if !ok || err != nil || version <= 0 {
			return 0, fmt.Errorf("invalid migration filename: %s", file)
		}
		if version > latest {
			latest = version
		}
	}
	if latest == 0 {
		return 0, fmt.Errorf("no schema migrations embedded")
	}
	return latest, nil
}

func verifySchema(ctx context.Context, pool *pgxpool.Pool, expected int64) error {
	var version int64
	var dirty bool
	if err := pool.QueryRow(ctx, "SELECT version, dirty FROM schema_migrations").Scan(&version, &dirty); err != nil {
		return fmt.Errorf("read schema migration state (expected version %d): %w", expected, databaseError(err))
	}
	if dirty || version != expected {
		return fmt.Errorf("schema incompatible: expected=%d actual=%d dirty=%t; inspect migration state before starting", expected, version, dirty)
	}
	// A table-only baseline is not sufficient for the existing IAM queries.
	// Require the explicitly installed runtime adapter before accepting traffic.
	var ready bool
	if err := pool.QueryRow(ctx, `
SELECT to_regclass('public.active_sessions') IS NOT NULL
   AND to_regprocedure('public.record_iam_security_event()') IS NOT NULL
   AND to_regprocedure('public.bdspro_cleanup_deleted_owner()') IS NOT NULL
   AND (SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal
        AND tgname IN ('iam_users_security_events','iam_sessions_security_events',
          'iam_oauth_security_events','iam_mfa_security_events',
          'iam_workspace_security_events','iam_membership_security_events',
          'bdspro_cleanup_users','bdspro_cleanup_sessions',
          'bdspro_cleanup_user_totp_credentials','bdspro_cleanup_workspaces')
        AND tgenabled IN ('O','A')) = 10
   AND (SELECT count(*) FROM pg_indexes WHERE schemaname='public'
        AND indexname IN ('users_email_unique', 'users_username_unique', 'user_oauth_accounts_subject_unique', 'user_oauth_accounts_provider_unique', 'sessions_token_hash_unique', 'reauthentication_proofs_token_hash_key', 'pending_totp_enrollments_generation_key', 'user_totp_credentials_generation_key', 'mfa_login_proofs_generation_browser_hash_key', 'workspaces_one_personal_idx', 'workspace_invitations_workspace_id_user_id_key')) = 11
`).Scan(&ready); err != nil {
		return fmt.Errorf("read schema runtime objects: %w", databaseError(err))
	}
	if !ready {
		return fmt.Errorf("schema runtime adapter missing; run make migrateup against the development database")
	}
	return nil
}
