package main

import (
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"errors"
	"fmt"
	"log"
	"math/big"
	"net/http"
	"net/url"
	"time"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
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

type registerRequest struct {
	Username string `json:"username"`
	Email string `json:"email"`
	Password string `json:"password"`
}

type proofRequest struct {
	Email string `json:"email"`
	BrowserToken string `json:"browserToken"`
	Code string `json:"code"`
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

func (a *authService) register(w http.ResponseWriter, r *http.Request) {
	var req registerRequest
	if !readAuthJSON(w, r, &req) {
		return
	}
	req.Email = normalizeEmail(req.Email)
	req.Username = normalizeUsername(req.Username)
	if !validUsername(req.Username) { writeStatus(w,http.StatusBadRequest,"invalid_username"); return }
	if !validEmail(req.Email) {
		writeStatus(w, http.StatusBadRequest, "invalid_registration")
		return
	}
	if !validPassword(req.Password) {
		writeStatus(w, http.StatusBadRequest, "invalid_new_password")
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
		q := db.New(tx)
		_, err := q.GetUserByEmail(ctx, req.Email)
		if err == nil {
			status = http.StatusConflict
			return nil
		}
		if !errors.Is(err, pgx.ErrNoRows) {
			return err
		}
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
		if violatesUniqueConstraint(err, "email_verifications_pkey") {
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
		response := registrationTiming(issuedVerification, "delivery_failed")
		response.BrowserToken = browser
		w.Header().Set("Retry-After", fmt.Sprint(response.RetryAfter))
		authJSON(w, http.StatusServiceUnavailable,response)
		return
	}
	response := registrationTiming(issuedVerification, "verification_required")
	response.BrowserToken = browser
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
		w.Header().Set("Retry-After",fmt.Sprint(response.RetryAfter))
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

func registrationVerificationMessage(email, code, link string) mailMessage {
	return renderMail(context.Background(),"registration",email,mailTemplateData{Code:code,Link:link,Minutes:int(registrationVerificationTTL/time.Minute)})
}

func (a *authService) deliverRegistrationVerification(ctx context.Context, email, code, token string) error {
	link := a.frontendURL+"/auth/register/verify#"+url.Values{"email":{email},"token":{token}}.Encode()
	return a.mail.Send(ctx, renderMail(ctx,"registration",email,mailTemplateData{Code:code,Link:link,Minutes:int(registrationVerificationTTL/time.Minute)}))
}

func (a *authService) verifyRegistrationLink(w http.ResponseWriter,r *http.Request) {
	var req struct {
		Email string `json:"email"`
		BrowserToken string `json:"browserToken"`
		LinkToken string `json:"linkToken"`
	}
	if !readAuthJSON(w,r,&req) { return }
	req.Email=normalizeEmail(req.Email)
	browser,ok:=tokenHash(req.BrowserToken)
	link,valid:=tokenHash(req.LinkToken)
	if !validEmail(req.Email) || !ok || !valid {
		writeStatus(w,http.StatusBadRequest,"invalid_or_expired_verification_link"); return
	}
	if !a.allow(w,r,"register_link_verify",req.Email,15) { return }
	a.completeRegistration(w,r,req.Email,browser,"",link)
}

// Both proof paths use the same identity lock and transaction. The link
// requires both mailbox capability and original browser capability so an
// unsolicited verification link cannot activate an attacker's chosen password.
func (a *authService) completeRegistration(w http.ResponseWriter,r *http.Request,email string,browser []byte,code string,link []byte) {
	var result userResponse
	verified:=false
	failure:="invalid_or_expired_code"
	if link!=nil { failure="invalid_or_expired_verification_link" }
	err:=a.emailTx(r.Context(),email,func(ctx context.Context,tx pgx.Tx)error{
		q:=db.New(tx)
		v,err:=q.GetEmailVerification(ctx,email)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err!=nil { return err }
		if v.VerifiedUserID.Valid || !hmac.Equal(v.BrowserHash,browser) || !time.Now().Before(v.ExpiresAt.Time) { return nil }
		if link!=nil {
			if !hmac.Equal(v.LinkHash,link) { return nil }
		} else {
			if v.Attempts>=maxCodeAttempts { return nil }
			if !hmac.Equal(v.CodeMac,a.registrationCodeMAC(email,code,browser)) {
				return q.IncrementEmailVerificationAttempts(ctx,email)
			}
		}
		_,err=q.GetUserByEmail(ctx,email)
		if err==nil { return nil }
		if !errors.Is(err,pgx.ErrNoRows) { return err }
		if err := reserveUsername(ctx, q, v.Username); err != nil { return err }
		user,err:=q.CreateVerifiedUser(ctx,db.CreateVerifiedUserParams{DisplayName:"",Email:email,Username:v.Username,GoogleAutoLinkAllowed:eligibleGmailAddress(email),PasswordHash:pgtype.Text{String:v.PasswordHash,Valid:true}})
		if err!=nil { return err }
		if err := q.RecordSecurityEvent(ctx, db.RecordSecurityEventParams{UserID:user.ID, Event:"account.created"}); err != nil { return err }
		n,err:=q.CompleteEmailVerification(ctx,db.CompleteEmailVerificationParams{Email:email,VerifiedUserID:pgtype.Int8{Int64:user.ID,Valid:true},ExpiresAt:dbTime(time.Now().Add(registrationReceiptTTL))})
		if err!=nil { return err }
		if n!=1 { return errors.New("registration completion lost pending proof") }
		result=toUserResponse(user)
		verified=true
		return nil
	})
	if err!=nil {
		if errors.Is(err, errUsernameAlreadyExists) { writeStatus(w,http.StatusConflict,"username_already_exists"); return }
		authFailure(w,"complete registration",err); return
	}
	if !verified { writeStatus(w,http.StatusBadRequest,failure); return }
	a.notifyWelcome(r.Context(),result.Email)
	authJSON(w,http.StatusCreated,result)
}

// A browser-bound completion receipt, not an authentication credential.
// No account lookup by email alone and no session issued from this endpoint.
func (a *authService) registrationStatus(w http.ResponseWriter,r *http.Request) {
	var req proofRequest
	browser,ok:=a.readProof(w,r,&req,"register_status",false)
	if !ok { return }
	status:="invalid_challenge"
	var timing registrationResponse
	err:=a.emailTx(r.Context(),req.Email,func(ctx context.Context,tx pgx.Tx)error{
		q:=db.New(tx)
		v,err:=q.GetEmailVerification(ctx,req.Email)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err!=nil { return err }
		if !hmac.Equal(v.BrowserHash,browser) { return nil }
		if !v.VerifiedUserID.Valid {
			if time.Since(v.SentAt.Time)>=registrationResendTTL{return nil}
			status="verification_required"
			if !time.Now().Before(v.ExpiresAt.Time) { status="verification_expired" }
			timing=registrationTiming(v,status)
			return nil
		}
		if !time.Now().Before(v.ExpiresAt.Time) { return nil }
		user,err:=q.GetUserByID(ctx,v.VerifiedUserID.Int64)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err!=nil { return err }
		if user.Email==req.Email && user.EmailVerifiedAt.Valid { status="account_verified" }
		return nil
	})
	if err!=nil { authFailure(w,"registration status",err); return }
	if status=="invalid_challenge" { writeStatus(w,http.StatusBadRequest,status); return }
	if timing.Status != "" { authJSON(w,http.StatusOK,timing);return }
	writeStatus(w,http.StatusOK,status)
}

func remainingSeconds(deadline time.Time) int {
	left:=time.Until(deadline)
	if left<=0{return 0}
	return int((left+time.Second-1)/time.Second)
}

// Separate the validity of an issued code/link from the ability to resend
// using the original browser capability.
type registrationResponse struct {
	BrowserToken string    `json:"browserToken,omitempty"`
	ExpiresAt    time.Time `json:"expiresAt"`
	ResendUntil  time.Time `json:"resendUntil"`
	RetryAfter   int       `json:"retryAfter"`
	Status       string    `json:"status"`
}

func registrationTiming(v db.EmailVerification, status string) registrationResponse {
	return registrationResponse{
		Status:      status,
		ExpiresAt:   v.ExpiresAt.Time,
		ResendUntil: v.SentAt.Time.Add(registrationResendTTL),
		RetryAfter:  remainingSeconds(v.SentAt.Time.Add(resendInterval)),
	}
}
