package main

import (
	"context"
	"errors"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"unicode/utf8"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

// Occupation is self-reported onboarding information, never an authorization role.
func validOccupation(value string) bool {
	switch value {
	case "broker","investor","property_owner","buyer_renter","business","student","other":
		return true
	}
	return false
}

type profileDetails struct {
	IsPublic bool `json:"isPublic"`
	Bio string `json:"bio"`
	Website string `json:"website"`
	TwitterUsername string `json:"twitterUsername"`
	GithubUsername string `json:"githubUsername"`
}

var twitterProfilePattern=regexp.MustCompile(`^[A-Za-z0-9_]{1,15}package main

import (
	"context"
	"errors"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"unicode/utf8"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

// Occupation is self-reported onboarding information, never an authorization role.
func validOccupation(value string) bool {
	switch value {
	case "broker","investor","property_owner","buyer_renter","business","student","other":
		return true
	}
	return false
}

)
var githubProfilePattern=regexp.MustCompile(`^[A-Za-z0-9-]{1,39}package main

import (
	"context"
	"errors"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"unicode/utf8"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

// Occupation is self-reported onboarding information, never an authorization role.
func validOccupation(value string) bool {
	switch value {
	case "broker","investor","property_owner","buyer_renter","business","student","other":
		return true
	}
	return false
}

)

func validProfileDetails(p *profileDetails) bool {
	p.Bio=strings.TrimSpace(p.Bio)
	p.Website=strings.TrimSpace(p.Website)
	p.TwitterUsername=strings.TrimSpace(p.TwitterUsername)
	p.GithubUsername=strings.TrimSpace(p.GithubUsername)
	if utf8.RuneCountInString(p.Bio)>140||strings.ContainsRune(p.Bio,0)||len(p.Website)>2048{return false}
	if p.Website!="" {
		u,err:=url.Parse(p.Website)
		if err!=nil||u.Hostname()==""||u.User!=nil||(u.Scheme!="http"&&u.Scheme!="https"){return false}
	}
	return (p.TwitterUsername==""||twitterProfilePattern.MatchString(p.TwitterUsername))&&(p.GithubUsername==""||githubProfilePattern.MatchString(p.GithubUsername))
}
func detailsFromProfile(p db.UserProfile)profileDetails{
	return profileDetails{IsPublic:p.IsPublic,Bio:p.Bio,Website:p.Website,TwitterUsername:p.TwitterUsername,GithubUsername:p.GithubUsername}
}

func (a *authService) publicProfile(w http.ResponseWriter,r *http.Request) {
	username:=normalizeUsername(r.PathValue("username"))
	if !validUsername(username){writeStatus(w,404,"profile_not_found");return}
	ctx,cancel:=context.WithTimeout(r.Context(),a.timeout);defer cancel()
	p,err:=db.New(a.pool).GetPublicProfile(ctx,username)
	if errors.Is(err,pgx.ErrNoRows){writeStatus(w,404,"profile_not_found");return}
	if err!=nil{authFailure(w,"read public profile",err);return}
	authJSON(w,200,map[string]string{"username":p.Username,"displayName":p.DisplayName,"bio":p.Bio,"website":p.Website,"twitterUsername":p.TwitterUsername,"githubUsername":p.GithubUsername})
}

func (a *authService) getProfile(w http.ResponseWriter,r *http.Request) {
	hash,ok := bearerHash(r)
	if !ok { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	ctx,cancel := context.WithTimeout(r.Context(),a.timeout)
	defer cancel()
	q := db.New(a.pool)
	user,err := q.GetSessionUser(ctx,hash)
	if errors.Is(err,pgx.ErrNoRows) { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	if err != nil { authFailure(w,"profile session",err); return }
	p,err := q.GetUserProfile(ctx,user.ID)
	if err != nil && !errors.Is(err,pgx.ErrNoRows) { authFailure(w,"get profile",err); return }
	authJSON(w,http.StatusOK,map[string]any{"user":toUserResponse(user),"occupation":p.Occupation,"onboardingCompleted":err==nil,"details":detailsFromProfile(p)})
}

func (a *authService) saveProfile(w http.ResponseWriter,r *http.Request) {
	hash,ok := bearerHash(r)
	if !ok { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	var req struct {
		DisplayName string `json:"displayName"`
		Username string `json:"username"`
		Occupation string `json:"occupation"`
		Details *profileDetails `json:"details"`
	}
	if !readAuthJSON(w,r,&req) { return }
	if req.Details!=nil&&!validProfileDetails(req.Details){writeStatus(w,400,"invalid_profile_details");return}
	req.DisplayName=strings.TrimSpace(req.DisplayName)
	req.Username=normalizeUsername(req.Username)
	if req.Username!="" && !validUsername(req.Username) { writeStatus(w,http.StatusBadRequest,"invalid_username"); return }
	if req.DisplayName=="" || utf8.RuneCountInString(req.DisplayName)>100 || strings.ContainsAny(req.DisplayName,"\x00\r\n") || !validOccupation(req.Occupation) {
		writeStatus(w,http.StatusBadRequest,"invalid_profile"); return
	}
	ctx,cancel := context.WithTimeout(r.Context(),a.timeout)
	user,err := db.New(a.pool).GetSessionUser(ctx,hash)
	cancel()
	if errors.Is(err,pgx.ErrNoRows) { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	if err != nil { authFailure(w,"profile session",err); return }
	updated := false
	usernameConflict := false
	err = a.emailTx(r.Context(),user.Email,func(ctx context.Context,tx pgx.Tx) error {
		q:=db.New(tx)
		current,err:=q.GetSessionUser(ctx,hash)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err != nil { return err }
		if current.ID != user.ID || current.Email != user.Email { return nil }
		if !current.Username.Valid && req.Username=="" { usernameConflict=true; return nil }
		if req.Username!="" {
			if current.Username.Valid {
				if current.Username.String!=req.Username { usernameConflict=true; return nil }
			} else {
				n,err:=q.AssignUsername(ctx,db.AssignUsernameParams{ID:current.ID,Username:usernameValue(req.Username)})
				if err!=nil { return err }
				if n!=1 { usernameConflict=true; return nil }
			}
		}
		if err:=q.UpdateUserDisplayName(ctx,db.UpdateUserDisplayNameParams{ID:current.ID,DisplayName:req.DisplayName}); err!=nil { return err }
		if err:=q.UpsertUserProfile(ctx,db.UpsertUserProfileParams{UserID:current.ID,Occupation:req.Occupation}); err!=nil { return err }
		if p:=req.Details;p!=nil{
			if err:=q.UpdateProfileDetails(ctx,db.UpdateProfileDetailsParams{UserID:current.ID,IsPublic:p.IsPublic,Bio:p.Bio,Website:p.Website,TwitterUsername:p.TwitterUsername,GithubUsername:p.GithubUsername});err!=nil{return err}
		}
		updated=true
		return nil
	})
	if err!=nil {
		if violatesUniqueConstraint(err,"users_username_unique") { writeStatus(w,http.StatusConflict,"username_already_exists"); return }
		authFailure(w,"save profile",err); return
	}
	if usernameConflict { writeStatus(w,http.StatusConflict,"username_immutable"); return }
	if !updated { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	writeStatus(w,http.StatusOK,"profile_saved")
}
