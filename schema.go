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
//go:embed db/migrations/*.sql
var schemaFiles embed.FS

func expectedSchemaVersion() (int64, error) {
	entries, err := fs.ReadDir(schemaFiles, "db/migrations")
	if err != nil {
		return 0, err
	}
	up := make(map[int64]string)
	down := make(map[int64]string)
	var latest int64
	for _, entry := range entries {
		file := entry.Name()
		stem, ok := strings.CutSuffix(file, ".up.sql")
		direction := up
		if !ok {
			stem, ok = strings.CutSuffix(file, ".down.sql")
			direction = down
		}
		if !ok || entry.IsDir() {
			return 0, fmt.Errorf("invalid migration filename: %s", file)
		}
		prefix, name, ok := strings.Cut(stem, "_")
		version, err := strconv.ParseInt(prefix, 10, 64)
		if !ok || name == "" || err != nil || version <= 0 || prefix != fmt.Sprintf("%06d", version) {
			return 0, fmt.Errorf("invalid migration filename: %s", file)
		}
		if _, exists := direction[version]; exists {
			return 0, fmt.Errorf("duplicate migration version: %s", file)
		}
		direction[version] = stem
		if version > latest {
			latest = version
		}
	}
	if latest == 0 || len(up) == 0 {
		return 0, fmt.Errorf("no schema migrations embedded")
	}
	for version, stem := range up {
		if down[version] != stem {
			return 0, fmt.Errorf("missing or mismatched down migration: %s", stem)
		}
	}
	for version, stem := range down {
		if up[version] != stem {
			return 0, fmt.Errorf("missing or mismatched up migration: %s", stem)
		}
	}
	return latest, nil
}

func verifySchema(ctx context.Context, pool *pgxpool.Pool, expected int64) error {
	var count, version int64
	var dirty bool
	// A migration state must contain exactly one row, not merely a
	// matching first row. Read the complete state in one statement.
	if err := pool.QueryRow(ctx, `
		SELECT count(*), COALESCE(min(version), 0), COALESCE(bool_or(dirty), true)
		FROM public.schema_migrations
	`).Scan(&count, &version, &dirty); err != nil {
		return fmt.Errorf("read schema migration state (expected version %d): %w", expected, databaseError(err))
	}
	if count != 1 {
		return fmt.Errorf("invalid schema migration state: expected one row, got %d", count)
	}
	if dirty || version != expected {
		return fmt.Errorf("schema incompatible: expected=%d actual=%d dirty=%t; inspect migration state before starting", expected, version, dirty)
	}
	return nil
}
