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
	if err := pool.QueryRow(ctx, "SELECT version, dirty FROM public.schema_migrations").Scan(&version, &dirty); err != nil {
		return fmt.Errorf("read schema migration state (expected version %d): %w", expected, databaseError(err))
	}
	if dirty || version != expected {
		return fmt.Errorf("schema incompatible: expected=%d actual=%d dirty=%t; inspect migration state before starting", expected, version, dirty)
	}
	return nil
}
