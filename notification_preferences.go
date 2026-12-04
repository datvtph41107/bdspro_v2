package main

import (
	"context"
	"net/http"

	db "github.com/bdspro/db/sqlc"
)

type notificationPreference struct {
	Topic string `json:"topic"`
	Group string `json:"group"`
	Label string `json:"label"`
	Email bool `json:"email"`
	InApp bool `json:"inApp"`
}

// Catalog is the canonical allowlist. These are saved preferences, not
// promises of delivery. Mandatory security and verification mail is separate.
var notificationCatalog = [...]notificationPreference{
	{Topic:"team_invitation", Group:"Team", Label:"When someone invites me to a team", Email:true, InApp:true},
	{Topic:"team_invitation_response", Group:"Team", Label:"When someone responds to my team invitation", Email:false, InApp:true},
	{Topic:"team_role_changed", Group:"Team", Label:"When my team role changes", Email:true, InApp:true},
	{Topic:"team_membership_changed", Group:"Team", Label:"When my team membership changes", Email:true, InApp:true},
	{Topic:"workspace_updated", Group:"Workspaces", Label:"A workspace I belong to is updated", Email:false, InApp:true},
	{Topic:"workspace_deleted", Group:"Workspaces", Label:"A workspace I belong to is deleted", Email:true, InApp:true},
}

func validNotificationTopic(topic string) bool {
	for _, item := range notificationCatalog {
		if item.Topic == topic { return true }
	}
	return false
}

func readNotificationPreferences(ctx context.Context, q *db.Queries, userID int64) ([]notificationPreference,error) {
	stored,err:=q.ListNotificationPreferences(ctx,userID)
	if err!=nil{return nil,err}
	items:=append([]notificationPreference(nil),notificationCatalog[:]...)
	for i:=range items {
		for _, row:=range stored {
			if row.Topic!=items[i].Topic {continue}
			switch row.Channel {
			case "email":items[i].Email=row.Enabled
			case "inApp":items[i].InApp=row.Enabled
			}
		}
	}
	return items,nil
}

type notificationPreferencesResponse struct {
	Preferences []notificationPreference `json:"preferences"`
	DeliveryAvailable bool `json:"deliveryAvailable"`
}

func (a *authService) notificationPreferences(w http.ResponseWriter,r *http.Request) {
	hash,ok:=bearerHash(r)
	if !ok {writeStatus(w,401,"invalid_session");return}
	var items []notificationPreference
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session)error{
		var err error
		items,err=readNotificationPreferences(ctx,q,s.UserID)
		return err
	})
	if err!=nil{authFailure(w,"read notification preferences",err);return}
	if !active{writeStatus(w,401,"invalid_session");return}
	authJSON(w, http.StatusOK, notificationPreferencesResponse{Preferences: items})
}

func (a *authService) updateNotificationPreference(w http.ResponseWriter,r *http.Request) {
	hash,ok:=bearerHash(r)
	if !ok{writeStatus(w,401,"invalid_session");return}
	var req struct {
		Topic string `json:"topic"`
		Channel string `json:"channel"`
		Enabled *bool `json:"enabled"`
	}
	if !readAuthJSON(w,r,&req){return}
	if !validNotificationTopic(req.Topic)||(req.Channel!="email"&&req.Channel!="inApp")||req.Enabled==nil{
		writeStatus(w,400,"invalid_notification_preference");return
	}
	var items []notificationPreference
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session)error{
		if err:=q.UpsertNotificationPreference(ctx,db.UpsertNotificationPreferenceParams{UserID:s.UserID,Topic:req.Topic,Channel:req.Channel,Enabled:*req.Enabled});err!=nil{return err}
		var err error
		items,err=readNotificationPreferences(ctx,q,s.UserID)
		return err
	})
	if err!=nil{authFailure(w,"update notification preference",err);return}
	if !active{writeStatus(w,401,"invalid_session");return}
	authJSON(w, http.StatusOK, notificationPreferencesResponse{Preferences: items})
}
