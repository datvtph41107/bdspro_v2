package main

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"net"
	"net/http"
	"net/url"
	"strings"
	"time"
	"unicode/utf8"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

const googleProvider = "google"
const googleRequestTTL = 10 * time.Minute

type googleProfile struct {
	Sub string `json:"sub"`
	Email string `json:"email"`
	EmailVerified bool `json:"email_verified"`
	Name string `json:"name"`
	HostedDomain string `json:"hd"`
}

// Start returns a URL for the frontend to navigate to. The frontend stores the
// browser token in transient storage and sends it with the returned code/state.
func (a *authService) googleStart(w http.ResponseWriter, r *http.Request) {
	if a.google.ClientID == "" {
		writeStatus(w, http.StatusServiceUnavailable, "google_not_configured")
		return
	}
	var req struct { Intent string `json:"intent"`; StaySignedIn bool `json:"staySignedIn"` }
	if !readAuthJSON(w,r,&req) { return }
	if req.Intent != "login" && req.Intent != "link" {
		writeStatus(w,http.StatusBadRequest,"invalid_intent")
		return
	}
	if !a.allow(w,r,"google_start",googleSource(r),20) { return }
	ctx,cancel := context.WithTimeout(r.Context(),a.timeout)
	defer cancel()
	q := db.New(a.pool)
	var sessionHash []byte
	if req.Intent == "link" {
		var ok bool
		sessionHash,ok = bearerHash(r)
		if !ok { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
		user,err := q.GetSessionUser(ctx,sessionHash)
		if errors.Is(err,pgx.ErrNoRows) { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
		if err != nil { authFailure(w,"google link session",err); return }
		if !user.PasswordHash.Valid { writeStatus(w,http.StatusConflict,"password_not_set"); return }
		_,err = q.GetUserOAuthAccount(ctx,db.GetUserOAuthAccountParams{UserID:user.ID,Provider:googleProvider})
		if err == nil { writeStatus(w,http.StatusConflict,"google_already_linked"); return }
		if !errors.Is(err,pgx.ErrNoRows) { authFailure(w,"google link lookup",err); return }
	}
	state,err := newToken()
	if err != nil { authFailure(w,"google state",err); return }
	browser,err := newToken()
	if err != nil { authFailure(w,"google browser token",err); return }
	verifier,err := newToken()
	if err != nil { authFailure(w,"google PKCE verifier",err); return }
	stateHash,_ := tokenHash(state)
	browserHash,_ := tokenHash(browser)
	challenge := sha256.Sum256([]byte(verifier))
	if err := q.DeleteExpiredGoogleOAuthRequests(ctx); err != nil { authFailure(w,"expire google requests",err); return }
	err = q.CreateGoogleOAuthRequest(ctx,db.CreateGoogleOAuthRequestParams{
		StateHash:stateHash, BrowserHash:browserHash, CodeVerifier:verifier,
		Intent:req.Intent, SessionHash:sessionHash, ExpiresAt:dbTime(time.Now().Add(googleRequestTTL)), StaySignedIn:req.Intent=="login" && req.StaySignedIn,
	})
	if err != nil { authFailure(w,"create google request",err); return }
	params := url.Values{
		"client_id": {a.google.ClientID}, "redirect_uri": {a.google.RedirectURI},
		"response_type": {"code"}, "scope": {"openid email profile"},
		"state": {state}, "code_challenge": {base64.RawURLEncoding.EncodeToString(challenge[:])},
		"code_challenge_method": {"S256"}, "prompt": {"select_account"},
	}
	authJSON(w,http.StatusOK,map[string]string{
		"authorizationUrl":"https://accounts.google.com/o/oauth2/v2/auth?"+params.Encode(),
		"browserToken":browser,
		"expiresIn":"600",
	})
}

// Trust only the identity fetched from Google's UserInfo endpoint with an
// access token obtained by this backend through the code exchange. No client
// supplied email, access token or ID token is accepted.
func (a *authService) fetchGoogleProfile(ctx context.Context, code, verifier string) (googleProfile,error) {
	client := &http.Client{Timeout: 5*time.Second, CheckRedirect: func(*http.Request,[]*http.Request) error {
		return http.ErrUseLastResponse
	}}
	form := url.Values{
		"code": {code}, "code_verifier": {verifier}, "client_id": {a.google.ClientID},
		"client_secret": {a.google.ClientSecret}, "redirect_uri": {a.google.RedirectURI},
		"grant_type": {"authorization_code"},
	}
	req,err := http.NewRequestWithContext(ctx,http.MethodPost,"https://oauth2.googleapis.com/token",strings.NewReader(form.Encode()))
	if err != nil { return googleProfile{},err }
	req.Header.Set("Content-Type","application/x-www-form-urlencoded")
	var token struct { AccessToken string `json:"access_token"`; TokenType string `json:"token_type"` }
	if err := googleJSON(client,req,&token); err != nil { return googleProfile{},err }
	if token.AccessToken == "" || len(token.AccessToken)>8192 || !strings.EqualFold(token.TokenType,"Bearer") {
		return googleProfile{},errors.New("invalid google token response")
	}
	req,err = http.NewRequestWithContext(ctx,http.MethodGet,"https://openidconnect.googleapis.com/v1/userinfo",nil)
	if err != nil { return googleProfile{},err }
	req.Header.Set("Authorization","Bearer "+token.AccessToken)
	var profile googleProfile
	if err := googleJSON(client,req,&profile); err != nil { return googleProfile{},err }
	profile.Email = normalizeEmail(profile.Email)
	profile.Name = strings.TrimSpace(profile.Name)
	if profile.Sub == "" || len(profile.Sub)>255 || strings.ContainsAny(profile.Sub,"\x00\r\n") {
		return googleProfile{},errors.New("invalid google subject")
	}
	return profile,nil
}

func googleJSON(client *http.Client, req *http.Request, dst any) error {
	resp,err := client.Do(req)
	if err != nil { return errors.New("google request failed") }
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK { return errors.New("google rejected request") }
	body,err := io.ReadAll(io.LimitReader(resp.Body, 64*1024+1))
	if err != nil || len(body)>64*1024 { return errors.New("invalid google response") }
	if err := json.NewDecoder(bytes.NewReader(body)).Decode(dst); err != nil {
		return errors.New("invalid google JSON")
	}
	return nil
}

func eligibleGmailAddress(email string) bool {
	return email==normalizeEmail(email) && validEmail(email) && strings.HasSuffix(email,"@gmail.com")
}

func (p googleProfile) authoritativeEmail() bool {
	return p.EmailVerified && validEmail(p.Email) &&
		(eligibleGmailAddress(p.Email) || p.HostedDomain!="")
}

// Deliberately narrower than Google's authoritative-email rule for new
// accounts. Workspace mailboxes may be reassigned; third-party email_verified
// is not current ownership proof. A historical account or explicit unlink
// cannot regain automatic association merely because the email matches.
func canAutoLinkGoogle(user db.User,p googleProfile) bool {
	return user.GoogleAutoLinkAllowed && user.PasswordHash.Valid &&
		user.EmailVerifiedAt.Valid && p.EmailVerified &&
		user.Email==p.Email && eligibleGmailAddress(p.Email)
}

func (a *authService) googleComplete(w http.ResponseWriter,r *http.Request) {
	if a.google.ClientID == "" { writeStatus(w,http.StatusServiceUnavailable,"google_not_configured"); return }
	var req struct {
		Code string `json:"code"`
		State string `json:"state"`
		BrowserToken string `json:"browserToken"`
		Password string `json:"password"`
		Factor string `json:"factor"`
		CodeMFA string `json:"mfaCode"`
	}
	if !readAuthJSON(w,r,&req) { return }
	state,ok := tokenHash(req.State)
	browser,browserOK := tokenHash(req.BrowserToken)
	if !ok || !browserOK || req.Code=="" || len(req.Code)>4096 || len(req.Password)>256 {
		writeStatus(w,http.StatusBadRequest,"invalid_google_request"); return
	}
	if !a.allow(w,r,"google_complete",googleSource(r),20) { return }
	ctx,cancel := context.WithTimeout(r.Context(),a.timeout)
	flow,err := db.New(a.pool).ConsumeGoogleOAuthRequest(ctx,db.ConsumeGoogleOAuthRequestParams{StateHash:state,BrowserHash:browser})
	cancel()
	if errors.Is(err,pgx.ErrNoRows) { writeStatus(w,http.StatusBadRequest,"invalid_or_expired_google_state"); return }
	if err != nil { authFailure(w,"consume google request",err); return }
	var sessionHash []byte
	if flow.Intent=="link" {
		var ok bool
		sessionHash,ok = bearerHash(r)
		if !ok || !hmac.Equal(sessionHash,flow.SessionHash) {
			writeStatus(w,http.StatusUnauthorized,"invalid_session"); return
		}
	} else if flow.Intent!="login" {
		writeStatus(w,http.StatusBadRequest,"invalid_intent"); return
	}
	ctx,cancel = context.WithTimeout(r.Context(),10*time.Second)
	profile,err := a.fetchGoogleProfile(ctx,req.Code,flow.CodeVerifier)
	cancel()
	if err != nil { writeStatus(w,http.StatusBadGateway,"google_authentication_failed"); return }
	if !a.allow(w,r,"google_subject",profile.Sub,10) { return }
	if flow.Intent=="link" {
		if !a.acquire(w) { return }
		defer func(){ <-a.work }()
		a.linkGoogle(w,r,profile,sessionHash,req.Password,req.Factor,req.CodeMFA)
		return
	}
	a.loginGoogle(w,r,profile,flow.StaySignedIn,browser)
}

// Acquire the provider lock first; then the same email lock used by password
// registration/login/recovery. This serializes account linking and creation
// among cooperating application writers. Migration 9 also enforces identity
// uniqueness for writers that do not participate in this lock protocol.
func (a *authService) googleTx(ctx context.Context,subject string,fn func(context.Context,*db.Queries) error) error {
	ctx,cancel := context.WithTimeout(ctx,a.timeout)
	defer cancel()
	tx,err := a.pool.Begin(ctx)
	if err != nil { return err }
	defer tx.Rollback(context.Background())
	q := db.New(tx)
	if err := q.LockIdentity(ctx,"oauth:google:"+subject); err != nil { return err }
	if err := fn(ctx,q); err != nil { return err }
	return tx.Commit(ctx)
}

func (a *authService) loginGoogle(w http.ResponseWriter,r *http.Request,p googleProfile,staySignedIn bool,browserHash []byte) {
	token,err := newToken()
	if err != nil { authFailure(w,"google session",err); return }
	hash,_ := tokenHash(token)
	var issued db.Session
	status := http.StatusOK
	message := ""
	var user db.User
	created := false
	linkedNow := false
	associationPending := false
	var mfaProof string
	err = a.googleTx(r.Context(),p.Sub,func(ctx context.Context,q *db.Queries) error {
		linked,err := q.GetOAuthAccount(ctx,db.GetOAuthAccountParams{Provider:googleProvider,ProviderUserID:p.Sub})
		switch {
		case err == nil:
			user,err = q.GetUserByID(ctx,linked.UserID)
			if err != nil { return err }
			lockedEmail := user.Email
			if err := q.LockIdentity(ctx,"email:"+lockedEmail); err != nil { return err }
			user,err = q.GetUserByID(ctx,linked.UserID)
			if err != nil { return err }
			if user.Email != lockedEmail {
				status,message=http.StatusConflict,"identity_changed_retry"
				return nil
			}
		case errors.Is(err,pgx.ErrNoRows):
			if !p.authoritativeEmail() {
				status,message=http.StatusForbidden,"email_verification_required"
				return nil
			}
			if err := q.LockIdentity(ctx,"email:"+p.Email); err != nil { return err }
			blocked,err:=a.googleDeletionGuard(ctx,q,p.Email,p.Sub)
			if err!=nil{return err}
			if blocked {status,message=http.StatusConflict,"account_recently_deleted";return nil}
			user,err = q.GetUserByEmail(ctx,p.Email)
			if err == nil {
				if !canAutoLinkGoogle(user,p) {
					status,message=http.StatusConflict,"account_link_required"
					return nil
				}
				// Never overwrite an existing provider mapping, including
				// a different subject asserting the same email.
				_,err=q.GetUserOAuthAccount(ctx,db.GetUserOAuthAccountParams{UserID:user.ID,Provider:googleProvider})
				if err==nil { status,message=http.StatusConflict,"google_already_linked"; return nil }
				if !errors.Is(err,pgx.ErrNoRows) { return err }
				associationPending=true
				break
			}
			if !errors.Is(err,pgx.ErrNoRows) { return err }
			name := p.Name
			if name == "" || utf8.RuneCountInString(name)>100 { name = strings.SplitN(p.Email,"@",2)[0] }
			if utf8.RuneCountInString(name)>100 { name = string([]rune(name)[:100]) }
			user,err = q.CreateVerifiedUser(ctx,db.CreateVerifiedUserParams{DisplayName:name,Email:p.Email})
			if err != nil { return err }
			err = q.CreateOAuthAccount(ctx,db.CreateOAuthAccountParams{UserID:user.ID,Provider:googleProvider,ProviderUserID:p.Sub})
			if err != nil { return err }
			if err := q.DeleteEmailVerification(ctx,p.Email); err != nil { return err }
			created = true
		default:
			return err
		}
		if !user.EmailVerifiedAt.Valid {
			status,message=http.StatusForbidden,"email_not_verified"
			return nil
		}
		method := "google"
		if associationPending { method="google_association" }
		mfaProof,err=a.beginMFALogin(ctx,q,r,user.ID,method,p.Sub,browserHash,staySignedIn)
		if err!=nil { return err }
		if mfaProof!="" { status=http.StatusAccepted; return nil }
		if associationPending {
			if err:=associateGoogleSignIn(ctx,q,user.ID,p.Sub);err!=nil { return err }
			linkedNow=true
		}
		issued,err=issueSession(ctx,q,r,user.ID,hash,"google",staySignedIn)
		return err
	})
	if err != nil {
		// Account creation, mapping and session are rolled back together.
		if violatesUniqueConstraint(err, "users_email_unique") {
			writeStatus(w, http.StatusConflict, "account_link_required")
			return
		}
		if violatesUniqueConstraint(err, "user_oauth_accounts_subject_unique") ||
			violatesUniqueConstraint(err, "user_oauth_accounts_provider_unique") {
			writeStatus(w, http.StatusConflict, "google_already_linked")
			return
		}
		if !writeMFALoginError(w,err) { authFailure(w,"google login",err) }
		return
	}
	if status==http.StatusAccepted { writeMFARequired(w,mfaProof); return }
	if status!=http.StatusOK { writeStatus(w,status,message); return }
	if linkedNow {
		// One shared notification timeout; do not send a second welcome.
		ctx,cancel:=context.WithTimeout(r.Context(),a.mail.cfg.Timeout)
		a.notifySignInChange(ctx,user.Email,"Google sign-in was connected to your BDSPro account during sign-in.")
		a.notifySignIn(ctx,r,user.Email,"google",issued.CreatedAt.Time,false)
		cancel()
	} else {
		a.notifySignIn(r.Context(), r, user.Email, "google", issued.CreatedAt.Time, created)
	}
	a.writeLoginSession(w,r,toUserResponse(user),issued,token)
}

func (a *authService) linkGoogle(w http.ResponseWriter,r *http.Request,p googleProfile,sessionHash []byte,password,factor,code string) {
	generation,err:=a.reserveSessionMFA(r,sessionHash,factor,code)
	if err!=nil { if !writeMFALoginError(w,err) { authFailure(w,"reserve Google link MFA",err) }; return }
	status := http.StatusOK
	message := "google_linked"
	var email string
	err = a.googleTx(r.Context(),p.Sub,func(ctx context.Context,q *db.Queries) error {
		user,err := q.GetSessionUser(ctx,sessionHash)
		if errors.Is(err,pgx.ErrNoRows) { status,message=http.StatusUnauthorized,"invalid_session"; return nil }
		if err != nil { return err }
		if err := q.LockIdentity(ctx,"email:"+user.Email); err != nil { return err }
		// Password reset may have revoked this session while we waited.
		user,err = q.GetSessionUser(ctx,sessionHash)
		if errors.Is(err,pgx.ErrNoRows) { status,message=http.StatusUnauthorized,"invalid_session"; return nil }
		if err != nil { return err }
		_,err = q.GetOAuthAccount(ctx,db.GetOAuthAccountParams{Provider:googleProvider,ProviderUserID:p.Sub})
		if err == nil {
			// No automatic merge or silent success for a stale link flow.
			status,message=http.StatusConflict,"google_already_linked"
			return nil
		}
		if !errors.Is(err,pgx.ErrNoRows) { return err }
		if !p.EmailVerified || !validEmail(p.Email) || p.Email!=user.Email {
			status,message=http.StatusForbidden,"google_email_mismatch"; return nil
		}
		_,err = q.GetUserOAuthAccount(ctx,db.GetUserOAuthAccountParams{UserID:user.ID,Provider:googleProvider})
		if err == nil { status,message=http.StatusConflict,"google_already_linked"; return nil }
		if !errors.Is(err,pgx.ErrNoRows) { return err }
		// First link to an email/password account requires current password,
		// not only possession of a potentially stolen bearer session.
		if !user.PasswordHash.Valid || !verifyPassword(password,user.PasswordHash.String) {
			status,message=http.StatusUnauthorized,"invalid_credentials"; return nil
		}
		if err:=a.consumeSessionMFA(ctx,q,user.ID,generation,factor,code);err!=nil { return err }
		if err := q.CreateOAuthAccount(ctx,db.CreateOAuthAccountParams{UserID:user.ID,Provider:googleProvider,ProviderUserID:p.Sub}); err != nil { return err }
		if err := q.DisableGoogleAutoLink(ctx,user.ID); err != nil { return err }
		if err := invalidateSignInChange(ctx,q,user.ID,"google_linked"); err != nil { return err }
		email=user.Email
		return nil
	})
	if err != nil {
		if violatesUniqueConstraint(err, "user_oauth_accounts_subject_unique") ||
			violatesUniqueConstraint(err, "user_oauth_accounts_provider_unique") {
			writeStatus(w, http.StatusConflict, "google_already_linked")
			return
		}
		if !writeMFALoginError(w,err) { authFailure(w,"google link",err) }
		return
	}
	if status != http.StatusOK { writeStatus(w,status,message); return }
	a.notifySignInChange(r.Context(),email,"Google sign-in was connected to your BDSPro account.")
	a.clearSelectedSessionCookie(w,r)
	authJSON(w,http.StatusOK,map[string]any{"status":message,"signInRequired":true})
}

func googleSource(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil { return r.RemoteAddr }
	return host
}
