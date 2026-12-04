package main

import (
	"bufio"
	"errors"
	"encoding/hex"
	"fmt"
	"net"
	"net/mail"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"
)

// Additional HTTP write budget beyond the configured SMTP timeout.
const httpWriteAllowance = 15 * time.Second

type config struct {
	Environment string
	TrustedProxyIP net.IP
	Addr              string
	ReadHeaderTimeout time.Duration
	IdleTimeout       time.Duration
	ShutdownTimeout   time.Duration

	DatabaseURL      string
	DBConnectTimeout time.Duration
	DBQueryTimeout   time.Duration

	SMTP smtpConfig
	AuthKey []byte
	TOTPKey totpKeyConfig
	MFAEnrollmentEnabled bool
	PasswordBlocklistFile string
	Google googleConfig
	FrontendURL string
}

type googleConfig struct {
	ClientID string
	ClientSecret string
	RedirectURI string
}

type smtpConfig struct {
	Host     string
	Port     string
	From string
	TLSMode string
	Username string
	Password string
	Timeout  time.Duration
}

func loadConfig() (config, error) {
	if err := loadEnv(".env"); err != nil {
		return config{}, err
	}

	cfg := config{
		Environment: os.Getenv("APP_ENV"),
		PasswordBlocklistFile: os.Getenv("PASSWORD_BLOCKLIST_FILE"),
		Addr: "127.0.0.1:8080",
	}
	if cfg.Environment == "" {
		cfg.Environment = "local"
	}
	switch cfg.Environment {
	case "local", "dev", "production":
	default:
		return config{}, errors.New("APP_ENV must be local, dev or production")
	}

	if value, ok := os.LookupEnv("HTTP_ADDR"); ok {
		cfg.Addr = value
	}

	_, port, err := net.SplitHostPort(cfg.Addr)
	if err != nil {
		return config{}, fmt.Errorf(
			"HTTP_ADDR must be host:port: %w", err,
		)
	}

	n, err := strconv.Atoi(port)
	if err != nil || n < 1 || n > 65535 {
		return config{}, errors.New(
			"HTTP_ADDR must use a numeric port from 1 to 65535",
		)
	}

	cfg.ReadHeaderTimeout, err = durationEnv(
		"HTTP_READ_HEADER_TIMEOUT", 5*time.Second,
	)
	if err != nil {
		return config{}, err
	}

	cfg.IdleTimeout, err = durationEnv(
		"HTTP_IDLE_TIMEOUT", 60*time.Second,
	)
	if err != nil {
		return config{}, err
	}

	cfg.ShutdownTimeout, err = durationEnv(
		"HTTP_SHUTDOWN_TIMEOUT", 10*time.Second,
	)
	if err != nil {
		return config{}, err
	}

	cfg.DatabaseURL = os.Getenv("DATABASE_URL")
	if strings.TrimSpace(cfg.DatabaseURL) == "" {
		return config{}, errors.New("DATABASE_URL is required")
	}

	cfg.DBConnectTimeout, err = durationEnv(
		"DB_CONNECT_TIMEOUT", 5*time.Second,
	)
	if err != nil {
		return config{}, err
	}

	cfg.DBQueryTimeout, err = durationEnv(
		"DB_QUERY_TIMEOUT", 2*time.Second,
	)
	if err != nil {
		return config{}, err
	}

	cfg.SMTP = smtpConfig{
		Host:     os.Getenv("SMTP_HOST"),
		Port:     os.Getenv("SMTP_PORT"),
		From: os.Getenv("SMTP_FROM"),
		TLSMode: os.Getenv("SMTP_TLS_MODE"),
		Username: os.Getenv("SMTP_USERNAME"),
		Password: os.Getenv("SMTP_PASSWORD"),
	}

	if cfg.SMTP.Host == "" {
		return config{}, errors.New("SMTP_HOST is required")
	}

	portNumber, err := strconv.Atoi(cfg.SMTP.Port)
	if err != nil || portNumber < 1 || portNumber > 65535 {
		return config{}, errors.New("invalid SMTP_PORT")
	}

	// Preserve existing Gmail configuration when migrating an older .env.
	if cfg.SMTP.TLSMode == "" {
		cfg.SMTP.TLSMode = "implicit"
	}
	if cfg.SMTP.From == "" && (cfg.SMTP.TLSMode == "implicit" || cfg.SMTP.TLSMode == "starttls") {
		cfg.SMTP.From = cfg.SMTP.Username
	}
	sender, err := mail.ParseAddress(cfg.SMTP.From)
	if err != nil || sender.Address != cfg.SMTP.From || strings.ContainsAny(cfg.SMTP.From, "\r\n") {
		return config{}, errors.New("invalid SMTP_FROM")
	}
	switch cfg.SMTP.TLSMode {
	case "none":
		ip := net.ParseIP(cfg.SMTP.Host)
		if ip == nil || !ip.IsLoopback() {
			return config{}, errors.New("plaintext SMTP requires a loopback IP")
		}
		if cfg.SMTP.Username != "" || cfg.SMTP.Password != "" {
			return config{}, errors.New("plaintext SMTP must not use credentials")
		}
	case "implicit", "starttls":
		if cfg.SMTP.Username == "" || cfg.SMTP.Password == "" {
			return config{}, errors.New("SMTP credentials are required")
		}
	default:
		return config{}, errors.New("invalid SMTP_TLS_MODE")
	}

	cfg.SMTP.Timeout, err = durationEnv(
		"SMTP_TIMEOUT", 10*time.Second,
	)
	if err != nil {
		return config{}, err
	}

	// http.Server.WriteTimeout must remain positive after adding its allowance.
	if cfg.SMTP.Timeout > time.Duration(1<<63-1)-httpWriteAllowance {
		return config{}, errors.New("SMTP_TIMEOUT exceeds the HTTP write timeout range")
	}

	cfg.AuthKey, err = hex.DecodeString(os.Getenv("AUTH_OTP_KEY"))
	if err != nil || len(cfg.AuthKey) != 32 {
		return config{}, errors.New("AUTH_OTP_KEY must contain 32 random bytes encoded as 64 hex characters")
	}

	cfg.TOTPKey, err = parseTOTPKey(os.Getenv("MFA_TOTP_KEY"), os.Getenv("MFA_TOTP_KEY_ID"), cfg.AuthKey)
	if err != nil {
		return config{}, err
	}
	if err := cfg.TOTPKey.loadPrevious(os.Getenv("MFA_TOTP_PREVIOUS_KEYS"), cfg.AuthKey); err != nil { return config{}, err }
	if raw := os.Getenv("MFA_ENROLLMENT_ENABLED"); raw != "" {
		if raw != "true" && raw != "false" { return config{}, errors.New("MFA_ENROLLMENT_ENABLED must be true or false") }
		cfg.MFAEnrollmentEnabled = raw == "true"
	}
	if cfg.MFAEnrollmentEnabled && cfg.TOTPKey.ID == 0 { return config{}, errors.New("MFA enrollment requires an active encryption key") }

	cfg.Google = googleConfig{
		ClientID: os.Getenv("GOOGLE_CLIENT_ID"),
		ClientSecret: os.Getenv("GOOGLE_CLIENT_SECRET"),
		RedirectURI: os.Getenv("GOOGLE_REDIRECT_URI"),
	}
	if cfg.Google.ClientID != "" || cfg.Google.ClientSecret != "" || cfg.Google.RedirectURI != "" {
		u, err := url.Parse(cfg.Google.RedirectURI)
		if err != nil || u.Hostname() == "" || u.User != nil || u.Fragment != "" || u.RawQuery != "" ||
			(u.Scheme != "https" && !(u.Scheme == "http" && (u.Hostname() == "localhost" || u.Hostname() == "127.0.0.1" || u.Hostname() == "::1"))) ||
			cfg.Google.ClientID == "" || cfg.Google.ClientSecret == "" {
			return config{}, errors.New("configure GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and a valid GOOGLE_REDIRECT_URI together")
		}
	}

	cfg.FrontendURL = os.Getenv("FRONTEND_URL")
	frontendExplicit := cfg.FrontendURL != ""
	if !frontendExplicit { cfg.FrontendURL = "http://localhost:3000" }
	origin, err := url.Parse(cfg.FrontendURL)
	if err != nil || origin.Hostname() == "" || origin.User != nil || origin.RawQuery != "" || origin.Fragment != "" || (origin.Path != "" && origin.Path != "/") || (origin.Scheme != "https" && !(origin.Scheme == "http" && (origin.Hostname() == "localhost" || origin.Hostname() == "127.0.0.1" || origin.Hostname() == "::1"))) {
		return config{}, errors.New("FRONTEND_URL must be an HTTPS origin or loopback HTTP origin")
	}
	cfg.FrontendURL = strings.TrimRight(cfg.FrontendURL, "/")
	if cfg.Environment != "local" {
		cfg.TrustedProxyIP = net.ParseIP(os.Getenv("TRUSTED_PROXY_IP"))
		if cfg.TrustedProxyIP == nil || !cfg.TrustedProxyIP.IsLoopback() { return config{},errors.New("deployed environment requires TRUSTED_PROXY_IP as exact loopback proxy IP") }
	}
	if err := validateAuthEnvironment(cfg, frontendExplicit); err != nil {
		return config{}, err
	}

	return cfg, nil
}

// One deployment contract: the frontend and API share an origin, with a
// same-host HTTPS reverse proxy in deployed environments. No environment
// may silently exchange an OAuth code for a different frontend callback.
func validateAuthEnvironment(cfg config, frontendExplicit bool) error {
	googleConfigured := cfg.Google.ClientID != "" || cfg.Google.ClientSecret != "" || cfg.Google.RedirectURI != ""
	if googleConfigured && (cfg.Google.ClientID == "" || cfg.Google.ClientSecret == "" ||
		cfg.Google.RedirectURI != cfg.FrontendURL+"/auth/google/callback") {
		return errors.New("GOOGLE_REDIRECT_URI must equal FRONTEND_URL + /auth/google/callback; configure all Google settings together")
	}
	switch cfg.Environment {
	case "local":
		return nil
	case "dev", "production":
	default:
		return errors.New("invalid APP_ENV")
	}
	origin, err := url.Parse(cfg.FrontendURL)
	if err != nil || !frontendExplicit || origin.Scheme != "https" || origin.Hostname() == "" {
		return errors.New("dev and production require an explicit HTTPS FRONTEND_URL")
	}
	host := strings.ToLower(strings.TrimSuffix(origin.Hostname(), "."))
	ip := net.ParseIP(host)
	if host == "localhost" || strings.HasSuffix(host, ".localhost") || (ip != nil && (ip.IsLoopback() || ip.IsUnspecified())) {
		return errors.New("dev and production FRONTEND_URL must not be loopback")
	}
	listenHost, _, err := net.SplitHostPort(cfg.Addr)
	if err != nil || net.ParseIP(listenHost) == nil || !net.ParseIP(listenHost).IsLoopback() {
		return errors.New("dev and production HTTP_ADDR must be a loopback IP:port behind the same-host reverse proxy")
	}
	if (cfg.SMTP.TLSMode != "implicit" && cfg.SMTP.TLSMode != "starttls") || cfg.SMTP.Username == "" || cfg.SMTP.Password == "" {
		return errors.New("dev and production require authenticated TLS SMTP")
	}
	if !googleConfigured {
		return errors.New("dev and production require Google OAuth configuration for the supported sign-in journey")
	}
	return nil
}

func loadEnv(path string) error {
	file, err := os.Open(path)
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}

	if err != nil {
		return fmt.Errorf("open %s: %w", path, err)
	}
	defer file.Close()

	scanner := bufio.NewScanner(file)
	lineNumber := 0

	for scanner.Scan() {
		lineNumber++

		line := strings.TrimSpace(scanner.Text())

		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}

		key, value, ok := strings.Cut(line, "=")

		if !ok {
			return fmt.Errorf(
				"%s:%d: expected KEY=VALUE",
				path, lineNumber,
			)
		}

		key = strings.TrimSpace(key)
		value = strings.TrimSpace(value)

		if key == "" || strings.ContainsAny(key, " \t") {
			return fmt.Errorf(
				"%s:%d: invalid environment key",
				path, lineNumber,
			)
		}

		if _, exists := os.LookupEnv(key); exists {
			continue
		}

		if err := os.Setenv(key, value); err != nil {
			return fmt.Errorf(
				"%s:%d: invalid environment variable",
				path, lineNumber,
			)
		}
	}

	if err := scanner.Err(); err != nil {
		return fmt.Errorf("read %s: %w", path, err)
	}

	return nil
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
