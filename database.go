package main

import (
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"log"
	"net"
	"net/url"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

func openDatabase(
	ctx context.Context,
	cfg config,
) (*pgxpool.Pool, error) {
	poolConfig, err := pgxpool.ParseConfig(cfg.DatabaseURL)
	if err != nil {
		return nil, errors.New("invalid DATABASE_URL")
	}
	if cfg.Environment == "dev" || cfg.Environment == "production" {
		u, parseErr := url.Parse(cfg.DatabaseURL)
		secureEndpoint := func(host string, tlsConfig *tls.Config) bool {
			if host == "localhost" || net.ParseIP(host).IsLoopback() {
				return true
			}
			return parseErr == nil && u.Query().Get("sslmode") == "verify-full" &&
				tlsConfig != nil && !tlsConfig.InsecureSkipVerify && tlsConfig.ServerName == host
		}
		conn := poolConfig.ConnConfig
		if !secureEndpoint(conn.Host, conn.TLSConfig) {
			return nil, errors.New("remote deployed PostgreSQL requires sslmode=verify-full")
		}
		// pgx may try additional hosts or TLS fallback configurations.
		// Validate each candidate before any connection can be attempted.
		for _, fallback := range conn.Fallbacks {
			if fallback == nil || !secureEndpoint(fallback.Host, fallback.TLSConfig) {
				return nil, errors.New("remote deployed PostgreSQL fallback requires sslmode=verify-full")
			}
		}
	}
	poolConfig.ConnConfig.ConnectTimeout = cfg.DBConnectTimeout

	ctx, cancel := context.WithTimeout(
		ctx,
		cfg.DBConnectTimeout,
	)
	defer cancel()

	pool, err := pgxpool.NewWithConfig(ctx, poolConfig)
	if err != nil {
		return nil, fmt.Errorf(
			"create PostgreSQL pool: %w",
			databaseError(err),
		)
	}

	if err := pool.Ping(ctx); err != nil {
		pool.Close()

		return nil, fmt.Errorf(
			"ping PostgreSQL: %w",
			databaseError(err),
		)
	}

	return pool, nil
}

func databaseError(err error) error {
	switch {
	case errors.Is(err, context.DeadlineExceeded):
		return context.DeadlineExceeded

	case errors.Is(err, context.Canceled):
		return context.Canceled

	case errors.Is(err, syscall.ECONNREFUSED):
		return errors.New("connection refused")
	}

	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		if pgErr.Code == "42703" {
			return errors.New("PostgreSQL undefined column (SQLSTATE 42703); check migration version and generated query")
		}
		return fmt.Errorf(
			"PostgreSQL rejected operation (SQLSTATE %s)",
			pgErr.Code,
		)
	}

	return errors.New(
		"database operation failed; check connection configuration and PostgreSQL logs",
	)
}

// Match a specific uniqueness invariant, not every integrity failure.
// PostgreSQL details can contain personal data; never return them to clients.
func violatesUniqueConstraint(err error, name string) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) &&
		pgErr.Code == "23505" &&
		pgErr.ConstraintName == name
}

// Business transactions share one request-derived budget for acquire,
// locking, queries and commit. Rollback has its own bounded cleanup budget.
func (a *authService) transaction(ctx context.Context, fn func(context.Context, pgx.Tx) error) error {
	ctx, cancel := context.WithTimeout(ctx, a.timeout)
	defer cancel()

	tx, err := a.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer rollbackTransaction(tx)

	if err := fn(ctx, tx); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

const transactionRollbackTimeout = 5 * time.Second

// pgx does not automatically roll back when the begin context is canceled.
// A rollback after successful commit returns ErrTxClosed and is harmless.
func rollbackTransaction(tx pgx.Tx) {
	ctx, cancel := context.WithTimeout(context.Background(), transactionRollbackTimeout)
	defer cancel()
	if err := tx.Rollback(ctx); err != nil && !errors.Is(err, pgx.ErrTxClosed) {
		log.Printf("transaction rollback failed: %v", databaseError(err))
	}
}
