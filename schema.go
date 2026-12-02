package main

import (
	"context"
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"fmt"
	"io/fs"
	"strconv"
	"strings"
	"sync"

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

// Match the migration wrapper: sorted filenames and exact SQL bytes,
// each followed by a NUL delimiter. Detect edited applied CREATE files,
// not out-of-band manual DDL.
var expectedSchemaFingerprint = sync.OnceValues(func() (string, error) {
	names, err := fs.Glob(schemaFiles, "db/migrations/*.up.sql")
	if err != nil {
		return "", err
	}
	h := sha256.New()
	for _, name := range names {
		_, file, _ := strings.Cut(name, "db/migrations/")
		data, err := schemaFiles.ReadFile(name)
		if err != nil {
			return "", err
		}
		h.Write([]byte(file))
		h.Write([]byte{0})
		h.Write(data)
		h.Write([]byte{0})
	}
	return "bdspro-baseline-sha256:" + hex.EncodeToString(h.Sum(nil)), nil
})

func verifySchema(ctx context.Context, pool *pgxpool.Pool, expected int64) error {
	var version int64
	var dirty bool
	var fingerprint string
	if err := pool.QueryRow(ctx, "SELECT version, dirty, COALESCE(obj_description('public.schema_migrations'::regclass,'pg_class'),'') FROM public.schema_migrations").Scan(&version, &dirty, &fingerprint); err != nil {
		return fmt.Errorf("read schema migration state (expected version %d): %w", expected, databaseError(err))
	}
	if dirty || version != expected {
		return fmt.Errorf("schema incompatible: expected=%d actual=%d dirty=%t; inspect migration state before starting", expected, version, dirty)
	}
	want, err := expectedSchemaFingerprint()
	if err != nil {
		return err
	}
	if fingerprint != want {
		return fmt.Errorf("schema baseline fingerprint mismatch; rebuild a fresh development database, do not force")
	}
	return nil
}
