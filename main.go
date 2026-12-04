package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
)

func main() {
	if err := run(); err != nil {
		log.Printf("application failed: %v", err)
		os.Exit(1)
	}
}

func run() error {
	rotateKeys := len(os.Args) == 2 && os.Args[1] == "mfa-rotate"
	if len(os.Args) > 1 && !rotateKeys {
		return errors.New("unknown command")
	}

	cfg, err := loadConfig()
	if err != nil {
		return fmt.Errorf("load config: %w", err)
	}

	if cfg.Environment == "production" {
		return errors.New("canonical development schema is not approved for production; restore production integrity requirements first")
	}

	ctx, stop := signal.NotifyContext(
		context.Background(),
		os.Interrupt,
		syscall.SIGTERM,
	)
	defer stop()

	expected, err := expectedSchemaVersion()
	if err != nil {
		return err
	}

	pool, err := openDatabase(ctx, cfg)
	if err != nil {
		return fmt.Errorf("open database: %w", err)
	}

	defer func() {
		pool.Close()
		log.Print("PostgreSQL pool closed")
	}()

	log.Print("PostgreSQL connection verified")


	schemaCtx, cancelSchema := context.WithTimeout(ctx, cfg.DBQueryTimeout)
	err = verifySchema(schemaCtx, pool, expected)
	cancelSchema()
	if err != nil {
		return err
	}
	log.Printf("PostgreSQL schema verified: version=%d", expected)

	if rotateKeys {
		return rotateMFAKeys(ctx, pool, cfg.TOTPKey)
	}
	if err := validateStoredMFAKeys(ctx, pool, cfg.TOTPKey); err != nil {
		return err
	}
	auth, err := newAuth(pool, cfg)
	if err != nil {
		return fmt.Errorf("initialize authentication: %w", err)
	}

	server := &http.Server{
		Addr: cfg.Addr,
		Handler: ingress(cfg, newRouter(
			auth,
			readyHandler(pool, cfg.DBQueryTimeout),
		)),
		ReadHeaderTimeout: cfg.ReadHeaderTimeout,
		IdleTimeout:       cfg.IdleTimeout,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      cfg.SMTP.Timeout + httpWriteAllowance,
	}

	listener, err := (&net.ListenConfig{}).Listen(ctx, "tcp", server.Addr)
	if err != nil {
		return fmt.Errorf("listen HTTP: %w", err)
	}
	defer listener.Close()

	maintenanceCtx, stopMaintenance := context.WithCancel(ctx)
	maintenanceDone := make(chan struct{})
	go func() {
		defer close(maintenanceDone)
		runMaintenance(maintenanceCtx, pool, cfg.DBQueryTimeout)
	}()
	defer func() {
		stopMaintenance()
		<-maintenanceDone
	}()
	defer server.Close()

	log.Printf(
		"HTTP listener ready: environment=%s addr=%s read_header_timeout=%s idle_timeout=%s shutdown_timeout=%s",
		cfg.Environment,
		listener.Addr(),
		cfg.ReadHeaderTimeout,
		cfg.IdleTimeout,
		cfg.ShutdownTimeout,
	)

	serveErr := make(chan error, 1)

	go func() {
		serveErr <- server.Serve(listener)
	}()

	select {
	case err := <-serveErr:
		return fmt.Errorf("serve HTTP: %w", err)

	case <-ctx.Done():
		stop()
	}

	log.Print("shutdown requested; draining HTTP requests")

	shutdownCtx, cancel := context.WithTimeout(
		context.Background(),
		cfg.ShutdownTimeout,
	)
	defer cancel()

	if err := server.Shutdown(shutdownCtx); err != nil {
		return fmt.Errorf(
			"shutdown HTTP: %w",
			errors.Join(err, server.Close()),
		)
	}

	if err := <-serveErr; !errors.Is(err, http.ErrServerClosed) {
		return fmt.Errorf("serve HTTP: %w", err)
	}

	log.Print("HTTP server stopped gracefully")

	return nil
}
