package main

import (
	"fmt"
	"net"
	"os"
	"strconv"
	"time"
)

type config struct {
	Addr              string
	ReadHeaderTimeout time.Duration
	IdleTimeout       time.Duration
	ShutdownTimeout   time.Duration
}

func loadConfig() (config, error) {

	cfg := config{
		Addr: "127.0.0.1:8080",
	}

	if value, ok := os.LookupEnv("BDS_HTTP_ADDR"); ok {
		cfg.Addr = value
	}

	_, port, err := net.SplitHostPort(cfg.Addr)
	if err != nil {
		return config{}, fmt.Errorf(
			"BDS_HTTP_ADDR must be host:port: %w",
			err,
		)
	}

	n, err := strconv.Atoi(port)
	if err != nil || n < 1 || n > 65535 {
		return config{}, fmt.Errorf(
			"BDS_HTTP_ADDR must use a numeric port from 1 to 65535",
		)
	}

	cfg.ReadHeaderTimeout, err = durationEnv(
		"BDS_HTTP_READ_HEADER_TIMEOUT",
		5*time.Second,
	)
	if err != nil {
		return config{}, err
	}

	cfg.IdleTimeout, err = durationEnv(
		"BDS_HTTP_IDLE_TIMEOUT",
		60*time.Second,
	)
	if err != nil {
		return config{}, err
	}

	cfg.ShutdownTimeout, err = durationEnv(
		"BDS_HTTP_SHUTDOWN_TIMEOUT",
		10*time.Second,
	)
	if err != nil {
		return config{}, err
	}

	return cfg, nil
}

func durationEnv(
	key string,
	fallback time.Duration,
) (time.Duration, error) {
	value, ok := os.LookupEnv(key)
	if !ok {
		return fallback, nil
	}

	d, err := time.ParseDuration(value)
	if err != nil || d <= 0 {
		return 0, fmt.Errorf(
			"%s must be a positive duration (e.g. 5s)",
			key,
		)
	}

	return d, nil
}
