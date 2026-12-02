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
	"sort"
	"sync"
	"time"
	"unicode/utf8"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/pgtype"
)

const (
	registrationVerificationTTL = 10 * time.Minute
	registrationReceiptTTL = 24 * time.Hour
	registrationResendTTL = 24 * time.Hour
	resendInterval = time.Minute
	maxCodeAttempts = 5
	registrationCodeDigits = 6
)

type authService struct {
	pool *pgxpool.Pool
	passwordBlocklist map[string]struct{}
	mail *mailer
	key []byte
	totpKey totpKeyConfig
	mfaEnrollmentEnabled bool
	timeout time.Duration
	dummyPassword string
	mu sync.Mutex
	limits map[string]attemptWindow
	work chan struct{}
	google googleConfig
	frontendURL string
	cookieOnly bool
}

type attemptWindow struct {
	count int
	until time.Time
}

func newAuth(pool *pgxpool.Pool, cfg config) (*authService, error) {
	if _,err:=loadMailRenderer();err!=nil {return nil,fmt.Errorf("load mail resources: %w",err)}
	blocklist,err:=loadPasswordBlocklist(cfg.PasswordBlocklistFile)
	if err!=nil{return nil,err}
	dummy, err := hashPassword("dummy password, not a credential")
	if err != nil {
		return nil, err
	}
	return &authService{
		pool: pool,
		google: cfg.Google,
		frontendURL: cfg.FrontendURL,
		cookieOnly: cfg.Environment == "dev" || cfg.Environment == "production",
		mail: &mailer{cfg: cfg.SMTP},
		key: cfg.AuthKey,
		totpKey: cfg.TOTPKey,
		mfaEnrollmentEnabled: cfg.MFAEnrollmentEnabled,
		timeout: cfg.DBQueryTimeout,
		dummyPassword: dummy,
		limits: make(map[string]attemptWindow),
		passwordBlocklist: blocklist,
		work: make(chan struct{}, 4),
	}, nil
}

type registerRequest struct {
	Username string `json:"username"`
	Email string `json:"email"`
	Password string `json:"password"`
}

type loginRequest struct {
	Identifier string `json:"identifier"`
	Email string `json:"email"`
	Password string `json:"password"`
	StaySignedIn bool `json:"staySignedIn"`
	BrowserToken string `json:"browserToken"`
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
	Username string `json:"username,omitempty"`
	ID int64 `json:"id,string"`
	DisplayName string `json:"displayName"`
	Email string `json:"email"`
	EmailVerified bool `json:"emailVerified"`
	HasPassword bool `json:"hasPassword"`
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
	log.Printf("auth request_id=%s operation=%q: %v", w.Header().Get("X-Request-ID"), operation, databaseError(err))
	writeStatus(w, http.StatusInternalServerError, "internal_error")
}

// Reserve IP before target so attacker-selected email addresses cannot
// create unbounded target rows from one source. Charge each reservation
// independently before password/OTP/SMTP work; no refund on failure.
func (a *authService) allow(w http.ResponseWriter,r *http.Request,operation,target string,targetLimit int) bool {
	host,_,err:=net.SplitHostPort(r.RemoteAddr)
	if err!=nil { host=r.RemoteAddr }
	if ip:=net.ParseIP(host);ip!=nil { host=ip.String() } else { host="unknown" }
	ctx,cancel:=context.WithTimeout(r.Context(),a.timeout)
	defer cancel()
	q:=db.New(a.pool)
	for _,bucket:=range []struct{kind,value string;limit int32}{
		{"ip",host,60},{"target",target,int32(targetLimit)},
	} {
		mac:=hmac.New(sha256.New,a.key)
		mac.Write([]byte("rate-limit:v1\x00"+operation+"\x00"+bucket.kind+"\x00"+bucket.value))
		n,err:=q.ReserveAuthRateLimit(ctx,db.ReserveAuthRateLimitParams{BucketHash:mac.Sum(nil),MaxAttempts:bucket.limit})
		if err!=nil { authFailure(w,"reserve authentication budget",err);return false }
		if n!=1 { w.Header().Set("Retry-After","900");writeStatus(w,http.StatusTooManyRequests,"try_later");return false }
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

func newRegistrationCode() (string, error) {
	number, err := rand.Int(rand.Reader, big.NewInt(1000000))
	if err != nil {
		return "", err
	}
	return fmt.Sprintf("%0*d", registrationCodeDigits, number.Int64()), nil
}

func (a *authService) registrationCodeMAC(email, code string, browser []byte) []byte {
	mac := hmac.New(sha256.New, a.key)
	// Preserve the existing registration MAC domain byte-for-byte.
	// Canonical email cannot contain NUL.
	mac.Write([]byte("register\x00" + email + "\x00"))
	mac.Write(browser)
	mac.Write([]byte(code))
	return mac.Sum(nil)
}

func validRegistrationCode(code string) bool {
	if len(code) != registrationCodeDigits {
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
	return a.emailsTx(ctx, []string{email}, fn)
}

// The only multi-email lock path. All email locks are acquired in lexical
// order; never acquire a provider lock after an email lock.
func (a *authService) emailsTx(ctx context.Context, emails []string, fn func(context.Context, pgx.Tx) error) error {
	emails = append([]string(nil), emails...)
	sort.Strings(emails)
	ctx, cancel := context.WithTimeout(ctx, a.timeout)
	defer cancel()
	tx, err := a.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(context.Background())
	q := db.New(tx)
	for i, email := range emails {
		if i > 0 && email == emails[i-1] { continue }
		if err := q.LockIdentity(ctx, "email:"+email); err != nil {
			return err
		}
	}
	if err := fn(ctx, tx); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (a *authService) deliverCode(ctx context.Context, email, code, subject string) error {
	msg:=renderMail(ctx,"code",email,mailTemplateData{Code:code,Minutes:5})
	// Preserve the legacy explicit subject for existing callers.
	if subject!="" {msg.Subject=subject}
	return a.mail.Send(ctx,msg)
}

func (a *authService) register(w http.ResponseWriter, r *http.Request) {
	var req registerRequest
	if !readAuthJSON(w, r, &req) {
		return
	}
	req.Email = normalizeEmail(req.Email)
	req.Username = normalizeUsername(req.Username)
	if !validUsername(req.Username) { writeStatus(w,http.StatusBadRequest,"invalid_username"); return }
	if !validEmail(req.Email) || !validPassword(req.Password) {
		writeStatus(w, http.StatusBadRequest, "invalid_registration")
		return
	}
	if a.passwordBlocked(req.Password,req.Email,req.Username) { writeStatus(w,400,"password_blocked"); return }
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
	code, err := newRegistrationCode()
	if err != nil {
		authFailure(w, "registration code", err)
		return
	}
	linkToken, err := newToken()
	if err != nil { authFailure(w, "registration link token", err); return }
	linkHash, _ := tokenHash(linkToken)
	status := http.StatusAccepted
	conflict := "email_already_exists"
	var issuedVerification db.EmailVerification
	retryAfter:=60
	err = a.emailTx(r.Context(), req.Email, func(ctx context.Context, tx pgx.Tx) error {
		_, err := db.New(tx).GetUserByEmail(ctx, req.Email)
		if err == nil {
			status = http.StatusConflict
			return nil
		}
		if !errors.Is(err, pgx.ErrNoRows) {
			return err
		}
		q := db.New(tx)
		if req.Username != "" {
			_, err := q.GetUserByUsername(ctx,usernameValue(req.Username))
			if err == nil { status,conflict=http.StatusConflict,"username_already_exists"; return nil }
			if !errors.Is(err,pgx.ErrNoRows) { return err }
		}
		verification, err := q.GetEmailVerification(ctx, req.Email)
		if err == nil && time.Since(verification.SentAt.Time) < resendInterval {
			retryAfter=remainingSeconds(verification.SentAt.Time.Add(resendInterval))
			status = http.StatusTooManyRequests
			return nil
		}
		if err != nil && !errors.Is(err, pgx.ErrNoRows) {
			return err
		}
		if err := q.DeleteEmailVerification(ctx, req.Email); err != nil {
			return err
		}
		if err:=q.CreateEmailVerification(ctx, db.CreateEmailVerificationParams{
			Email: req.Email, DisplayName: "", PasswordHash: password, Username: usernameValue(req.Username),
			BrowserHash: browserHash, CodeMac: a.registrationCodeMAC(req.Email, code, browserHash), LinkHash: linkHash, ExpiresAt: dbTime(time.Now().Add(registrationVerificationTTL)),
		});err!=nil{return err}
		issuedVerification,err=q.GetEmailVerification(ctx,req.Email)
		return err
	})
	if err != nil {
		if violatesUniqueConstraint(err, "email_verifications_email_unique") {
			w.Header().Set("Retry-After", "60")
			writeStatus(w, http.StatusTooManyRequests, "resend_cooldown")
			return
		}
		authFailure(w, "register", err)
		return
	}
	if status == http.StatusConflict {
		writeStatus(w, status, conflict)
		return
	}
	if status == http.StatusTooManyRequests {
		w.Header().Set("Retry-After",fmt.Sprint(retryAfter))
		writeStatus(w, status, "resend_cooldown")
		return
	}
	if err := a.deliverRegistrationVerification(r.Context(), req.Email, code, linkToken); err != nil {
		log.Print("registration email delivery failed")
		response:=registrationTiming(issuedVerification,"delivery_failed");response["browserToken"]=browser
		w.Header().Set("Retry-After",fmt.Sprint(response["retryAfter"]))
		authJSON(w, http.StatusServiceUnavailable,response)
		return
	}
	response:=registrationTiming(issuedVerification,"verification_required");response["browserToken"]=browser
	authJSON(w,status,response)
}

func (a *authService) readProof(w http.ResponseWriter, r *http.Request, req *proofRequest, operation string, checkCode bool) ([]byte, bool) {
	if !readAuthJSON(w, r, req) {
		return nil, false
	}
	req.Email = normalizeEmail(req.Email)
	browser, ok := tokenHash(req.BrowserToken)
	if !validEmail(req.Email) || !ok || (checkCode && !validRegistrationCode(req.Code)) {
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
	code, err := newRegistrationCode()
	if err != nil {
		authFailure(w, "new code", err)
		return
	}
	linkToken, err := newToken()
	if err != nil { authFailure(w, "registration link token", err); return }
	linkHash, _ := tokenHash(linkToken)
	status := http.StatusAccepted
	var issuedVerification db.EmailVerification
	retryAfter:=60
	err = a.emailTx(r.Context(), req.Email, func(ctx context.Context, tx pgx.Tx) error {
		q := db.New(tx)
		v, err := q.GetEmailVerification(ctx, req.Email)
		if errors.Is(err, pgx.ErrNoRows) {
			status = http.StatusBadRequest
			return nil
		}
		if err != nil {
			return err
		}
		if v.VerifiedUserID.Valid || !hmac.Equal(v.BrowserHash, browser) || time.Since(v.SentAt.Time) >= registrationResendTTL {
			status = http.StatusBadRequest
			return nil
		}
		if time.Since(v.SentAt.Time) < resendInterval {
			retryAfter=remainingSeconds(v.SentAt.Time.Add(resendInterval))
			status = http.StatusTooManyRequests
			return nil
		}
		// Ensure the replacement is different from the previously issued code.
		mac := a.registrationCodeMAC(req.Email, code, browser)
		for hmac.Equal(v.CodeMac, mac) {
			code, err = newRegistrationCode()
			if err != nil { return err }
			mac = a.registrationCodeMAC(req.Email, code, browser)
		}
		if err:=q.RenewEmailVerification(ctx, db.RenewEmailVerificationParams{Email: req.Email, CodeMac: mac, LinkHash: linkHash, ExpiresAt: dbTime(time.Now().Add(registrationVerificationTTL))});err!=nil{return err}
		issuedVerification,err=q.GetEmailVerification(ctx,req.Email)
		return err
	})
	if err != nil {
		authFailure(w, "resend registration", err)
		return
	}
	if status == http.StatusTooManyRequests {
		w.Header().Set("Retry-After",fmt.Sprint(retryAfter))
		writeStatus(w, status, "resend_cooldown")
		return
	}
	if status != http.StatusAccepted {
		writeStatus(w, status, "invalid_challenge")
		return
	}
	if err := a.deliverRegistrationVerification(r.Context(), req.Email, code, linkToken); err != nil {
		log.Print("registration resend delivery failed")
		response:=registrationTiming(issuedVerification,"delivery_failed")
		w.Header().Set("Retry-After",fmt.Sprint(response["retryAfter"]))
		authJSON(w,http.StatusServiceUnavailable,response)
		return
	}
	authJSON(w,status,registrationTiming(issuedVerification,"verification_required"))
}

func (a *authService) verifyRegistration(w http.ResponseWriter, r *http.Request) {
	var req proofRequest
	browser, ok := a.readProof(w, r, &req, "register_verify", true)
	if !ok { return }
	a.completeRegistration(w, r, req.Email, browser, req.Code, nil)
}

func (a *authService) login(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if !readAuthJSON(w,r,&req) {
		return
	}
	// Old API clients may still send email, but never both fields.
	if req.Identifier!="" && req.Email!="" { writeStatus(w,http.StatusBadRequest,"invalid_request"); return }
	identifier:=strings.TrimSpace(req.Identifier)
	if req.Identifier=="" {
		identifier=normalizeEmail(req.Email)
		if !validEmail(identifier) { writeStatus(w,http.StatusBadRequest,"invalid_request"); return }
	} else if strings.Contains(identifier,"@") {
		identifier=normalizeEmail(identifier)
		if !validEmail(identifier) { writeStatus(w,http.StatusBadRequest,"invalid_request"); return }
	} else {
		identifier=normalizeUsername(identifier)
		if !validUsername(identifier) { writeStatus(w,http.StatusBadRequest,"invalid_request"); return }
	}
	if req.Password=="" || len(req.Password)>256 { writeStatus(w,http.StatusBadRequest,"invalid_request"); return }
	if !a.allow(w,r,"login",identifier,10) || !a.acquire(w) { return }
	defer func(){ <-a.work }()
	ctx,cancel:=context.WithTimeout(r.Context(),a.timeout)
	candidate,err:=loginUser(ctx,db.New(a.pool),identifier)
	cancel()
	if errors.Is(err,pgx.ErrNoRows) {
		verifyPassword(req.Password,a.dummyPassword)
		writeStatus(w,http.StatusUnauthorized,"invalid_credentials"); return
	}
	if err!=nil { authFailure(w,"resolve login identity",err); return }
	// Shared target limit across email and username, including email changes.
	if !a.allow(w,r,"login_account",fmt.Sprint(candidate.ID),10) { return }
	token,err := newToken()
	if err != nil {
		authFailure(w,"session token",err)
		return
	}
	hash,_ := tokenHash(token)
	var result userResponse
	var mfaProof string
	status := http.StatusUnauthorized
	var issued db.Session
	err = a.emailTx(r.Context(),candidate.Email,func(ctx context.Context,tx pgx.Tx) error {
		user,err := db.New(tx).GetUserByID(ctx,candidate.ID)
		if errors.Is(err,pgx.ErrNoRows) {
			verifyPassword(req.Password,a.dummyPassword)
			return nil
		}
		if err != nil { return err }
		// Email mutations use the same email lock. Revalidate after resolving
		// the alias; never issue a session using a stale identity snapshot.
		if user.Email!=candidate.Email || !matchesLoginIdentifier(user,identifier) {
			verifyPassword(req.Password,a.dummyPassword)
			return nil
		}
		if !user.PasswordHash.Valid {
			verifyPassword(req.Password, a.dummyPassword)
			return nil
		}
		if !verifyPassword(req.Password,user.PasswordHash.String) {
			return nil
		}
		if !user.EmailVerifiedAt.Valid {
			status = http.StatusForbidden
			return nil
		}
		browserHash,_ := tokenHash(req.BrowserToken)
		mfaProof,err = a.beginMFALogin(ctx,db.New(tx),r,user.ID,"password","",browserHash,req.StaySignedIn)
		if err != nil { return err }
		if mfaProof != "" { status=http.StatusAccepted; return nil }
		issued, err = issueSession(ctx, db.New(tx), r, user.ID, hash, "password", req.StaySignedIn)
		if err != nil { return err }
		result = toUserResponse(user)
		status = http.StatusOK
		return nil
	})
	if err != nil {
		if !writeMFALoginError(w,err) { authFailure(w,"login",err) }
		return
	}
	if status==http.StatusAccepted { writeMFARequired(w,mfaProof); return }
	if status != http.StatusOK {
		if status == http.StatusForbidden {
			writeStatus(w,status,"email_not_verified")
		} else {
			writeStatus(w,status,"invalid_credentials")
		}
		return
	}
	a.notifySignIn(r.Context(), r, result.Email, "password", issued.CreatedAt.Time, false)
	a.writeLoginSession(w,r,result,issued,token)
}

func bearerHash(r *http.Request) ([]byte,bool) {
	if selected:=cookieSession(r); selected.id!="" { return selected.hash,true }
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
	user, err := db.New(a.pool).GetSessionUser(ctx, hash)
	if errors.Is(err,pgx.ErrNoRows) {
		writeStatus(w,http.StatusUnauthorized,"invalid_session")
		return
	}
	if err != nil {
		authFailure(w,"get me",err)
		return
	}
	authJSON(w,http.StatusOK, toUserResponse(user))
}

func dbTime(t time.Time) pgtype.Timestamptz { return pgtype.Timestamptz{Time: t, Valid: true} }

func toUserResponse(user db.User) userResponse {
	return userResponse{ID: user.ID, Username: user.Username.String, DisplayName: user.DisplayName, Email: user.Email, EmailVerified: user.EmailVerifiedAt.Valid, HasPassword: user.PasswordHash.Valid}
}
