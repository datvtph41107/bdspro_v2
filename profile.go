package main

import (
	"context"
	"errors"
	"net/http"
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
	authJSON(w,http.StatusOK,map[string]any{"user":toUserResponse(user),"occupation":p.Occupation,"onboardingCompleted":err==nil})
}

func (a *authService) saveProfile(w http.ResponseWriter,r *http.Request) {
	hash,ok := bearerHash(r)
	if !ok { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	var req struct {
		DisplayName string `json:"displayName"`
		Occupation string `json:"occupation"`
	}
	if !readAuthJSON(w,r,&req) { return }
	req.DisplayName=strings.TrimSpace(req.DisplayName)
	if req.DisplayName=="" || utf8.RuneCountInString(req.DisplayName)>100 || strings.ContainsAny(req.DisplayName,"\x00\r\n") || !validOccupation(req.Occupation) {
		writeStatus(w,http.StatusBadRequest,"invalid_profile"); return
	}
	ctx,cancel := context.WithTimeout(r.Context(),a.timeout)
	user,err := db.New(a.pool).GetSessionUser(ctx,hash)
	cancel()
	if errors.Is(err,pgx.ErrNoRows) { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	if err != nil { authFailure(w,"profile session",err); return }
	updated := false
	err = a.emailTx(r.Context(),user.Email,func(ctx context.Context,tx pgx.Tx) error {
		q:=db.New(tx)
		current,err:=q.GetSessionUser(ctx,hash)
		if errors.Is(err,pgx.ErrNoRows) { return nil }
		if err != nil { return err }
		if current.ID != user.ID { return nil }
		if err:=q.UpdateUserDisplayName(ctx,db.UpdateUserDisplayNameParams{ID:current.ID,DisplayName:req.DisplayName}); err!=nil { return err }
		if err:=q.UpsertUserProfile(ctx,db.UpsertUserProfileParams{UserID:current.ID,Occupation:req.Occupation}); err!=nil { return err }
		updated=true
		return nil
	})
	if err!=nil { authFailure(w,"save profile",err); return }
	if !updated { writeStatus(w,http.StatusUnauthorized,"invalid_session"); return }
	writeStatus(w,http.StatusOK,"profile_saved")
}
