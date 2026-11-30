package main

import (
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"math/big"
	"net"
	"net/http"
	"net/mail"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

const (
	codeTTL = 5 * time.Minute
	resendInterval = time.Minute
	resetTTL = 15 * time.Minute
	sessionTTL = 7 * 24 * time.Hour
	maxCodeAttempts = 5
)

type authService struct {
	pool *pgxpool.Pool
	mail *mailer
	key []byte
	timeout time.Duration
	dummyPassword string
	mu sync.Mutex
	limits map[string]attemptWindow
	work chan struct{}
}

type attemptWindow struct {
	count int
	until time.Time
}

func newAuth(pool *pgxpool.Pool, cfg config) (*authService, error) {
	dummy, err := hashPassword("dummy password, not a credential")
	if err != nil {
		return nil, err
	}
	return &authService{
		pool: pool,
		mail: &mailer{cfg: cfg.SMTP},
		key: cfg.AuthKey,
		timeout: cfg.DBQueryTimeout,
		dummyPassword: dummy,
		limits: make(map[string]attemptWindow),
		work: make(chan struct{}, 4),
	}, nil
}

type registerRequest struct {
	DisplayName string `json:"displayName"`
	Email string `json:"email"`
	Password string `json:"password"`
}

type loginRequest struct {
	Email string `json:"email"`
	Password string `json:"password"`
}

type proofRequest struct {
	Email string `json:"email"`
	BrowserToken string `json:"browserToken"`
	Code string `json:"code"`
}

type resetRequest struct {
	Email string `json:"email"`
	ResetToken string `json:"resetToken"`
	Password string `json:"password"`
}

type userResponse struct {
	ID int64 `json:"id,string"`
	DisplayName string `json:"displayName"`
	Email string `json:"email"`
	EmailVerified bool `json:"emailVerified"`
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

func validEmail(email string) bool {
	if len(email) == 0 || len(email) > 254 || strings.ContainsAny(email, "\r\n") {
		return false
	}
	address, err := mail.ParseAddress(email)
	return err == nil && address.Address == email
}

func validPassword(password string) bool {
	return len(password) <= 256 && utf8.ValidString(password) && utf8.RuneCountInString(password) >= 15
}

func readAuthJSON(w http.ResponseWriter, r *http.Request, dst any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 16*1024)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(dst); err != nil {
		writeStatus(w, http.StatusBadRequest, "invalid_request")
		return false
	}
	if err := decoder.Decode(new(any)); !errors.Is(err, io.EOF) {
		writeStatus(w, http.StatusBadRequest, "invalid_request")
		return false
	}
	return true
}

func authJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(value); err != nil {
		log.Print("write auth response failed")
	}
}

func authFailure(w http.ResponseWriter, operation string, err error) {
	log.Printf("auth %s: %v", operation, databaseError(err))
	writeStatus(w, http.StatusInternalServerError, "internal_error")
}

// Limit both source and target; process-local deliberately for the local baseline.
// Never trust forwarding headers until a trusted reverse proxy is configured.
func (a *authService) allow(w http.ResponseWriter, r *http.Request, operation, email string, targetLimit int) bool {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		host = r.RemoteAddr
	}
	now := time.Now()
	a.mu.Lock()
	defer a.mu.Unlock()
	for key, entry := range a.limits {
		if !now.Before(entry.until) {
			delete(a.limits, key)
		}
	}
	if len(a.limits) >= 10000 {
		writeStatus(w, http.StatusTooManyRequests, "try_later")
		return false
	}
	keys := []string{operation + ":ip:" + host, operation + ":email:" + email}
	caps := []int{60, targetLimit}
	for i, key := range keys {
		if a.limits[key].count >= caps[i] {
			writeStatus(w, http.StatusTooManyRequests, "try_later")
			return false
		}
	}
	for _, key := range keys {
		entry := a.limits[key]
		if entry.until.IsZero() {
			entry.until = now.Add(15 * time.Minute)
		}
		entry.count++
		a.limits[key] = entry
	}
	return true
}

func (a *authService) acquire(w http.ResponseWriter) bool {
	select {
	case a.work <- struct{}{}:
		return true
	default:
		writeStatus(w, http.StatusTooManyRequests, "try_later")
		return false
	}
}

func newToken() (string, error) {
	var value [32]byte
	if _, err := rand.Read(value[:]); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(value[:]), nil
}

func tokenHash(token string) ([]byte, bool) {
	value, err := base64.RawURLEncoding.Strict().DecodeString(token)
	if err != nil || len(value) != 32 || len(token) != 43 {
		return nil, false
	}
	hash := sha256.Sum256(value)
	return hash[:], true
}

func newCode() (string, error) {
	number, err := rand.Int(rand.Reader, big.NewInt(100000000))
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%08d", number.Int64()), nil
}

func (a *authService) codeMAC(purpose, email, code string, browser []byte) []byte {
	mac := hmac.New(sha256.New, a.key)
	// Length separation is unambiguous: purpose/email cannot contain NUL.
	mac.Write([]byte(purpose + "\x00" + email + "\x00"))
	mac.Write(browser)
	mac.Write([]byte(code))
	return mac.Sum(nil)
}

func validCode(code string) bool {
	if len(code) != 8 {
		return false
	}
	for i := range code {
		if code[i] < '0' || code[i] > '9' {
			return false
		}
	}
	return true
}

// All email writers (registration, login, verification and reset) take the
// same transaction-scoped lock before reading/writing identity. This is not
// a replacement for a UNIQUE constraint against out-of-band SQL writers.
func (a *authService) emailTx(ctx context.Context, email string, fn func(context.Context, pgx.Tx) error) error {
	ctx, cancel := context.WithTimeout(ctx, a.timeout)
	defer cancel()
	tx, err := a.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(context.Background())
	if _, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", email); err != nil {
		return err
	}
	if err := fn(ctx, tx); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (a *authService) deliverCode(ctx context.Context, email, code, subject string) error {
	return a.mail.Send(ctx, mailMessage{
		To: email,
		Subject: subject,
		Body: "Mã xác minh BDSPro: " + code + "\nMã có hiệu lực trong 5 phút. Không chia sẻ mã này.",
	})
}

func (a *authService) register(w http.ResponseWriter, r *http.Request) {
	var req registerRequest
	if !readAuthJSON(w, r, &req) {
		return
	}
	req.Email = normalizeEmail(req.Email)
	req.DisplayName = strings.TrimSpace(req.DisplayName)
	if !validEmail(req.Email) || !validPassword(req.Password) || req.DisplayName == "" || utf8.RuneCountInString(req.DisplayName) > 100 {
		writeStatus(w, http.StatusBadRequest, "invalid_registration")
		return
	}
	if !a.allow(w, r, "register", req.Email, 5) || !a.acquire(w) {
		return
	}
	defer func() { <-a.work }()
	password, err := hashPassword(req.Password)
	if err != nil {
		authFailure(w, "hash password", err)
		return
	}
	browser, err := newToken()
	if err != nil {
		authFailure(w, "registration token", err)
		return
	}
	browserHash, _ := tokenHash(browser)
	code, err := newCode()
	if err != nil {
		authFailure(w, "registration code", err)
		return
	}
	status := http.StatusAccepted
	err = a.emailTx(r.Context(), req.Email, func(ctx context.Context, tx pgx.Tx) error {
		_, err := db.New(tx).GetUserByEmail(ctx, req.Email)
		if err == nil {
			status = http.StatusConflict
			return nil
		}
		if !errors.Is(err, pgx.ErrNoRows) {
			return err
		}
		var sent time.Time
		err = tx.QueryRow(ctx, "SELECT sent_at FROM email_verifications WHERE email=$1", req.Email).Scan(&sent)
		if err == nil && time.Since(sent) < resendInterval {
			status = http.StatusTooManyRequests
			return nil
		}
		if err != nil && !errors.Is(err, pgx.ErrNoRows) {
			return err
		}
		if _, err := tx.Exec(ctx, "DELETE FROM email_verifications WHERE email=$1", req.Email); err != nil {
			return err
		}
		_, err = tx.Exec(ctx, "INSERT INTO email_verifications (email,display_name,password,browser_hash,code_mac,expires_at,sent_at) VALUES ($1,$2,$3,$4,$5,$6,now())",
			req.Email, req.DisplayName, password, browserHash, a.codeMAC("register", req.Email, code, browserHash), time.Now().Add(codeTTL))
		return err
	})
	if err != nil {
		authFailure(w, "register", err)
		return
	}
	if status == http.StatusConflict {
		writeStatus(w, status, "email_already_exists")
		return
	}
	if status == http.StatusTooManyRequests {
		writeStatus(w, status, "resend_cooldown")
		return
	}
	if err := a.deliverCode(r.Context(), req.Email, code, "BDSPro - Xác minh email"); err != nil {
		log.Print("registration email delivery failed")
		authJSON(w, http.StatusServiceUnavailable, map[string]string{"status":"delivery_failed", "browserToken":browser})
		return
	}
	authJSON(w, status, map[string]string{"status":"verification_required", "browserToken":browser})
}

func (a *authService) readProof(w http.ResponseWriter, r *http.Request, req *proofRequest, operation string, checkCode bool) ([]byte, bool) {
	if !readAuthJSON(w, r, req) {
		return nil, false
	}
	req.Email = normalizeEmail(req.Email)
	browser, ok := tokenHash(req.BrowserToken)
	if !validEmail(req.Email) || !ok || (checkCode && !validCode(req.Code)) {
		writeStatus(w, http.StatusBadRequest, "invalid_proof")
		return nil, false
	}
	return browser, a.allow(w, r, operation, req.Email, 15)
}

func (a *authService) resendRegistration(w http.ResponseWriter, r *http.Request) {
	var req proofRequest
	browser, ok := a.readProof(w, r, &req, "register_resend", false)
	if !ok {
		return
	}
	code, err := newCode()
	if err != nil {
		authFailure(w, "new code", err)
		return
	}
	status := http.StatusAccepted
	err = a.emailTx(r.Context(), req.Email, func(ctx context.Context, tx pgx.Tx) error {
		var stored []byte
		var sent time.Time
		err := tx.QueryRow(ctx, "SELECT browser_hash,sent_at FROM email_verifications WHERE email=$1", req.Email).Scan(&stored,&sent)
		if errors.Is(err, pgx.ErrNoRows) {
			status = http.StatusBadRequest
			return nil
		}
		if err != nil {
			return err
		}
		if !hmac.Equal(stored, browser) || time.Since(sent) >= 24*time.Hour {
			status = http.StatusBadRequest
			return nil
		}
		if time.Since(sent) < resendInterval {
			status = http.StatusTooManyRequests
			return nil
		}
		_, err = tx.Exec(ctx, "UPDATE email_verifications SET code_mac=$2,attempts=0,expires_at=$3,sent_at=now() WHERE email=$1", req.Email, a.codeMAC("register", req.Email, code, browser), time.Now().Add(codeTTL))
		return err
	})
	if err != nil {
		authFailure(w, "resend registration", err)
		return
	}
	if status != http.StatusAccepted {
		writeStatus(w, status, "invalid_or_throttled_proof")
		return
	}
	if err := a.deliverCode(r.Context(), req.Email, code, "BDSPro - Xác minh email"); err != nil {
		log.Print("registration resend delivery failed")
		writeStatus(w, http.StatusServiceUnavailable, "delivery_failed")
		return
	}
	writeStatus(w, status, "verification_required")
}

func (a *authService) verifyRegistration(w http.ResponseWriter, r *http.Request) {
	var req proofRequest
	browser, ok := a.readProof(w, r, &req, "register_verify", true)
	if !ok {
		return
	}
	var result userResponse
	verified := false
	err := a.emailTx(r.Context(), req.Email, func(ctx context.Context, tx pgx.Tx) error {
		var stored, mac []byte
		var displayName, password string
		var attempts int
		var expires time.Time
		err := tx.QueryRow(ctx, "SELECT browser_hash,code_mac,display_name,password,attempts,expires_at FROM email_verifications WHERE email=$1", req.Email).Scan(&stored,&mac,&displayName,&password,&attempts,&expires)
		if errors.Is(err, pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}
		if !hmac.Equal(stored,browser) || !time.Now().Before(expires) || attempts >= maxCodeAttempts {
			return nil
		}
		if !hmac.Equal(mac,a.codeMAC("register",req.Email,req.Code,browser)) {
			_, err := tx.Exec(ctx, "UPDATE email_verifications SET attempts=attempts+1 WHERE email=$1", req.Email)
			return err // commit the failed attempt
		}
		q := db.New(tx)
		_, err = q.GetUserByEmail(ctx,req.Email)
		if err == nil {
			return nil
		}
		if !errors.Is(err,pgx.ErrNoRows) {
			return err
		}
		user, err := q.CreateUser(ctx,db.CreateUserParams{DisplayName:displayName,Email:req.Email,Password:password})
		if err != nil {
			return err
		}
		if _, err = tx.Exec(ctx, "UPDATE users SET email_verified_at=now(),updated_at=now() WHERE id=$1",user.ID); err != nil {
			return err
		}
		if _, err = tx.Exec(ctx, "DELETE FROM email_verifications WHERE email=$1",req.Email); err != nil {
			return err
		}
		result = userResponse{ID:user.ID,DisplayName:user.DisplayName,Email:user.Email,EmailVerified:true}
		verified = true
		return nil
	})
	if err != nil {
		authFailure(w,"verify registration",err)
		return
	}
	if !verified {
		writeStatus(w,http.StatusBadRequest,"invalid_or_expired_code")
		return
	}
	authJSON(w,http.StatusCreated,result)
}

func (a *authService) login(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if !readAuthJSON(w,r,&req) {
		return
	}
	req.Email = normalizeEmail(req.Email)
	if !validEmail(req.Email) || req.Password == "" || len(req.Password) > 256 {
		writeStatus(w,http.StatusBadRequest,"invalid_request")
		return
	}
	if !a.allow(w,r,"login",req.Email,10) || !a.acquire(w) {
		return
	}
	defer func(){ <-a.work }()
	token,err := newToken()
	if err != nil {
		authFailure(w,"session token",err)
		return
	}
	hash,_ := tokenHash(token)
	var result userResponse
	status := http.StatusUnauthorized
	expires := time.Now().Add(sessionTTL)
	err = a.emailTx(r.Context(),req.Email,func(ctx context.Context,tx pgx.Tx) error {
		user,err := db.New(tx).GetUserByEmail(ctx,req.Email)
		if errors.Is(err,pgx.ErrNoRows) {
			verifyPassword(req.Password,a.dummyPassword)
			return nil
		}
		if err != nil {
			return err
		}
		if !verifyPassword(req.Password,user.Password) {
			return nil
		}
		if !user.EmailVerifiedAt.Valid {
			status = http.StatusForbidden
			return nil
		}
		if _,err := tx.Exec(ctx,"INSERT INTO sessions (user_id,token_hash,expires_at) VALUES ($1,$2,$3)",user.ID,hash,expires); err != nil {
			return err
		}
		result = userResponse{ID:user.ID,DisplayName:user.DisplayName,Email:user.Email,EmailVerified:true}
		status = http.StatusOK
		return nil
	})
	if err != nil {
		authFailure(w,"login",err)
		return
	}
	if status != http.StatusOK {
		if status == http.StatusForbidden {
			writeStatus(w,status,"email_not_verified")
		} else {
			writeStatus(w,status,"invalid_credentials")
		}
		return
	}
	authJSON(w,status,map[string]any{"user":result,"accessToken":token,"tokenType":"Bearer","expiresAt":expires})
}

func bearerHash(r *http.Request) ([]byte,bool) {
	scheme, token, ok := strings.Cut(r.Header.Get("Authorization")," ")
	if !ok || !strings.EqualFold(scheme,"Bearer") {
		return nil,false
	}
	return tokenHash(token)
}

func (a *authService) me(w http.ResponseWriter,r *http.Request) {
	hash,ok := bearerHash(r)
	if !ok {
		writeStatus(w,http.StatusUnauthorized,"invalid_session")
		return
	}
	ctx,cancel := context.WithTimeout(r.Context(),a.timeout)
	defer cancel()
	var user userResponse
	err := a.pool.QueryRow(ctx,"SELECT u.id,u.display_name,u.email FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now() AND u.email_verified_at IS NOT NULL",hash).Scan(&user.ID,&user.DisplayName,&user.Email)
	if errors.Is(err,pgx.ErrNoRows) {
		writeStatus(w,http.StatusUnauthorized,"invalid_session")
		return
	}
	if err != nil {
		authFailure(w,"get me",err)
		return
	}
	user.EmailVerified = true
	authJSON(w,http.StatusOK,user)
}

func (a *authService) logout(w http.ResponseWriter,r *http.Request) {
	hash,ok := bearerHash(r)
	if !ok {
		writeStatus(w,http.StatusUnauthorized,"invalid_session")
		return
	}
	ctx,cancel := context.WithTimeout(r.Context(),a.timeout)
	defer cancel()
	if _,err := a.pool.Exec(ctx,"DELETE FROM sessions WHERE token_hash=$1",hash); err != nil {
		authFailure(w,"logout",err)
		return
	}
	writeStatus(w,http.StatusOK,"logged_out")
}
