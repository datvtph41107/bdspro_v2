package main

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"

	db "github.com/bdspro/db/sqlc"
	"github.com/jackc/pgx/v5"
)

func writeWorkspaceError(w http.ResponseWriter, err error) {
	if errors.Is(err, pgx.ErrNoRows) {
		writeStatus(w, http.StatusNotFound, "workspace_not_found")
		return
	}
	writeRequestError(w, "workspace operation", err)
}
func workspaceID(value string) (int64,bool) {
	if !validSessionSelector(value) {return 0,false}
	n,_:=strconv.ParseInt(value,10,64);return n,true
}
func workspaceName(value string) bool {
	return value!="" && utf8.ValidString(value) && utf8.RuneCountInString(value)<=100 && strings.IndexFunc(value,unicode.IsControl)==-1
}
func validTeamLogo(value string) bool {
	switch value {case "pink","orange","blue","purple","green":return true}
	return false
}
func validTeamTagline(value string) bool {
	return utf8.ValidString(value)&&utf8.RuneCountInString(value)<=140&&!strings.ContainsRune(value,0)
}
func memberRole(value string) bool {return value=="editor" || value=="viewer"}
func rawObjects(values [][]byte) []json.RawMessage {
	out:=make([]json.RawMessage,0,len(values));for _,v:=range values {out=append(out,json.RawMessage(v))};return out
}

// All workspace mutations use the actor's active session, then the workspace
// row lock. Owner is canonical in workspaces; members are editor/viewer only.
// Check access in the same transaction as each read/write, not in React.
func workspaceMembership(ctx context.Context,q *db.Queries,id,userID int64) (string,error) {
	ownerID, err := q.LockWorkspace(ctx, id)
	if err != nil { return "", err }
	if ownerID == userID {
		return "owner", nil
	}
	role, err := q.GetWorkspaceRole(ctx, db.GetWorkspaceRoleParams{WorkspaceID:id, UserID:userID})
	if err != nil { return "", err }
	// Only workspaces.owner_user_id can confer ownership.
	if !memberRole(role) { return "", requestProblem(http.StatusNotFound, "workspace_not_found") }
	return role, nil
}
func workspaceAccess(ctx context.Context, q *db.Queries, id int64, s db.Session, action string) (role, kind string, err error) {
	role, err = workspaceMembership(ctx, q, id, s.UserID)
	if err != nil { return "", "", err }
	kind, err = q.GetWorkspaceKind(ctx, id)
	if err != nil { return "", "", err }
	if kind != "team" && (kind != "personal" || role != "owner") {
		return "", "", requestProblem(http.StatusNotFound, "workspace_not_found")
	}
	// Leaving and revoking one's own grants remain possible after team access expires.
	if kind == "team" && action != "exit" {
		_, err := q.GetActiveWorkspaceGrantDeadline(ctx, db.GetActiveWorkspaceGrantDeadlineParams{WorkspaceID: id, SessionID: s.ID})
		if errors.Is(err, pgx.ErrNoRows) { return "", "", requestProblem(http.StatusForbidden, "team_access_required") }
		if err != nil { return "", "", err }
	}
	switch action {
	case "read", "exit":
		return role, kind, nil
	case "edit":
		if role == "owner" || role == "editor" { return role, kind, nil }
	case "admin":
		if role == "owner" { return role, kind, nil }
	}
	return "", "", requestProblem(http.StatusForbidden, "workspace_forbidden")
}
func (a *authService) workspaceRequest(w http.ResponseWriter,r *http.Request,operation string,fn func(context.Context,*db.Queries,db.Session)(any,error)) {
	var hash []byte
	var ok bool
	if r.Method == http.MethodGet || r.Method == http.MethodHead {
		hash, ok = bearerHash(r)
		if !ok { writeStatus(w, http.StatusUnauthorized, "invalid_session"); return }
	} else {
		hash, ok = a.securityActor(w, r, operation)
		if !ok { return }
		defer func(){ <-a.work }()
	}
	a.workspaceTransaction(w, r, hash, fn)
}

// Called after admission; sensitive changes reserve their factor before this transaction.
func (a *authService) workspaceTransaction(w http.ResponseWriter, r *http.Request, hash []byte, fn func(context.Context,*db.Queries,db.Session)(any,error)) {
	var result any
	active,err:=a.sessionTx(r,hash,func(ctx context.Context,q *db.Queries,s db.Session) error {
		var err error;result,err=fn(ctx,q,s);return err
	})
	if err!=nil {if !writeMFALoginError(w,err){writeWorkspaceError(w,err)};return}
	if !active {writeStatus(w,401,"invalid_session");return}
	authJSON(w,200,result)
}
func (a *authService) listWorkspaces(w http.ResponseWriter,r *http.Request) {
	a.workspaceRequest(w,r,"workspace_list",func(ctx context.Context,q *db.Queries,s db.Session)(any,error){
		items,err:=q.ListUserWorkspaces(ctx,s.UserID);if err!=nil{return nil,err}
		invites,err:=q.ListMyInvitations(ctx,s.UserID);if err!=nil{return nil,err}
		return struct {
			Workspaces []json.RawMessage `json:"workspaces"`
			Invitations []json.RawMessage `json:"invitations"`
		}{Workspaces: rawObjects(items), Invitations: rawObjects(invites)}, nil
	})
}
func (a *authService) createWorkspace(w http.ResponseWriter,r *http.Request) {
	var req struct {Name string `json:"name"`; Kind string `json:"kind"`; LogoColor string `json:"logoColor"`}
	if !readAuthJSON(w,r,&req){return};req.Name=strings.TrimSpace(req.Name)
	if req.LogoColor==""{req.LogoColor="pink"}
	if !validTeamLogo(req.LogoColor)||!workspaceName(req.Name)||(req.Kind!="personal"&&req.Kind!="team"){writeStatus(w,400,"invalid_workspace");return}
	a.workspaceRequest(w,r,"workspace_create",func(ctx context.Context,q *db.Queries,s db.Session)(any,error){
		id,err:=q.CreateWorkspace(ctx,db.CreateWorkspaceParams{UserID:s.UserID,Kind:req.Kind,Name:req.Name})
		if errors.Is(err,pgx.ErrNoRows) && req.Kind=="personal" {return nil,requestProblem(409,"personal_workspace_exists")}
		if err!=nil{return nil,err}
		if req.Kind=="team" {
			n,err:=q.UpdateTeamProfile(ctx,db.UpdateTeamProfileParams{ID:id,Name:req.Name,LogoColor:req.LogoColor})
			if err!=nil{return nil,err};if n!=1{return nil,requestProblem(409,"workspace_changed")}
		}
		return map[string]string{"id":strconv.FormatInt(id,10),"status":"workspace_created"},nil
	})
}
func (a *authService) getWorkspace(w http.ResponseWriter,r *http.Request) {
	id,ok:=workspaceID(r.PathValue("id"));if !ok {writeStatus(w,400,"invalid_workspace");return}
	a.workspaceRequest(w,r,"workspace_read",func(ctx context.Context,q *db.Queries,s db.Session)(any,error){
		role,kind,err:=workspaceAccess(ctx,q,id,s,"read");if err!=nil{return nil,err}
		view,err:=q.GetWorkspaceView(ctx,id);if err!=nil{return nil,err}
		members,err:=q.ListWorkspaceMembers(ctx,id);if err!=nil{return nil,err}
		var invites [][]byte
		if role=="owner" {invites,err=q.ListWorkspaceInvitations(ctx,id);if err!=nil{return nil,err}}
		result := struct {
			Workspace json.RawMessage `json:"workspace"`
			Role string `json:"role"`
			Members []json.RawMessage `json:"members"`
			Invitations []json.RawMessage `json:"invitations"`
			TeamAccessExpiresAt *time.Time `json:"teamAccessExpiresAt,omitempty"`
		}{
			Workspace: json.RawMessage(view), Role: role,
			Members: rawObjects(members), Invitations: rawObjects(invites),
		}
		if kind=="team" {
			deadline,err:=q.GetActiveWorkspaceGrantDeadline(ctx,db.GetActiveWorkspaceGrantDeadlineParams{WorkspaceID:id,SessionID:s.ID})
			if errors.Is(err,pgx.ErrNoRows){return nil,requestProblem(403,"team_access_required")};if err!=nil{return nil,err}
			result.TeamAccessExpiresAt = &deadline.Time
		}
		return result,nil
	})
}
func (a *authService) changeWorkspace(w http.ResponseWriter,r *http.Request) {
	id,ok:=workspaceID(r.PathValue("id"));if !ok {writeStatus(w,400,"invalid_workspace");return}
	var req struct {
		Action string `json:"action"`
		Name string `json:"name"`
		Tagline string `json:"tagline"`
		LogoColor string `json:"logoColor"`
		Identifier string `json:"identifier"`
		Role string `json:"role"`
		TargetID string `json:"targetID"`
		CurrentPassword string `json:"currentPassword"`
		Factor string `json:"factor"`
		Code string `json:"code"`
	}
	if !readAuthJSON(w,r,&req){return}
	sensitive:=req.Action=="transfer"||req.Action=="delete"||req.Action=="leave_and_delete"
	if sensitive && (req.CurrentPassword == "" || len(req.CurrentPassword) > 256) {
		writeStatus(w, http.StatusBadRequest, "invalid_request")
		return
	}
	hash, ok := a.securityActor(w, r, "workspace_change")
	if !ok { return }
	defer func(){ <-a.work }()
	var generation []byte
	if sensitive {
		var err error
		generation,err=a.reserveSessionMFA(r,hash,req.Factor,req.Code)
		if err!=nil{if !writeMFALoginError(w,err){authFailure(w,"workspace MFA reservation",err)};return}
	}
	a.workspaceTransaction(w,r,hash,func(ctx context.Context,q *db.Queries,s db.Session)(any,error){
		permission:="admin"
		if req.Action=="rename" {permission="edit"}
		if req.Action=="leave"||req.Action=="revoke_team_sessions" {permission="exit"}
		current,kind,err:=workspaceAccess(ctx,q,id,s,permission);if err!=nil{return nil,err}
		if sensitive {
			u,err:=q.GetUserByID(ctx,s.UserID);if err!=nil{return nil,err}
			if !u.PasswordHash.Valid{return nil,requestProblem(409,"password_not_set")}
			if !verifyPassword(req.CurrentPassword,u.PasswordHash.String){return nil,requestProblem(401,"invalid_credentials")}
			if err:=a.consumeSessionMFA(ctx,q,u.ID,generation,req.Factor,req.Code);err!=nil{return nil,err}
		}
		target,targetOK:=workspaceID(req.TargetID)
		var n int64
		switch req.Action {
		case "rename":
			req.Name=strings.TrimSpace(req.Name);if !workspaceName(req.Name){return nil,requestProblem(400,"invalid_workspace")}
			n,err=q.RenameWorkspace(ctx,db.RenameWorkspaceParams{ID:id,Name:req.Name})
		case "update_team_profile":
			req.Name=strings.TrimSpace(req.Name);req.Tagline=strings.TrimSpace(req.Tagline)
			if kind!="team"||!workspaceName(req.Name)||!validTeamTagline(req.Tagline)||!validTeamLogo(req.LogoColor){return nil,requestProblem(400,"invalid_team_profile")}
			n,err=q.UpdateTeamProfile(ctx,db.UpdateTeamProfileParams{ID:id,Name:req.Name,Tagline:req.Tagline,LogoColor:req.LogoColor})
		case "invite":
			if kind!="team" || !memberRole(req.Role){return nil,requestProblem(400,"invalid_invitation")}
			identifier:=strings.TrimSpace(req.Identifier)
			var user db.User
			if strings.Contains(identifier,"@") {
				identifier=normalizeEmail(identifier);if !validEmail(identifier){return nil,requestProblem(400,"invalid_invitation")}
				user,err=q.GetUserByEmail(ctx,identifier)
			} else {
				identifier=normalizeUsername(identifier);if !validUsername(identifier){return nil,requestProblem(400,"invalid_invitation")}
				user,err=q.GetUserByUsername(ctx,usernameValue(identifier))
			}
			if errors.Is(err,pgx.ErrNoRows){return nil,requestProblem(404,"invite_account_not_found")};if err!=nil{return nil,err}
			if !user.EmailVerifiedAt.Valid {return nil,requestProblem(404,"invite_account_not_found")}
			existing,err:=q.GetWorkspaceRole(ctx,db.GetWorkspaceRoleParams{WorkspaceID:id,UserID:user.ID});if err!=nil{return nil,err}
			if existing!="" {return nil,requestProblem(409,"already_workspace_member")}
			n,err=q.PutWorkspaceInvitation(ctx,db.PutWorkspaceInvitationParams{WorkspaceID:id,UserID:user.ID,Role:req.Role})
		case "revoke_invite":
			if kind!="team"||!targetOK{return nil,requestProblem(400,"invalid_invitation")}
			n,err=q.RevokeWorkspaceInvitation(ctx,db.RevokeWorkspaceInvitationParams{ID:target,WorkspaceID:id})
		case "change_role","remove_member","transfer":
			if kind!="team"||!targetOK||target==s.UserID{return nil,requestProblem(400,"invalid_member")}
			targetRole,e:=q.GetWorkspaceRole(ctx,db.GetWorkspaceRoleParams{WorkspaceID:id,UserID:target});if e!=nil{return nil,e}
			if !memberRole(targetRole){return nil,requestProblem(404,"member_not_found")}
			switch req.Action {
			case "change_role":
				if !memberRole(req.Role){return nil,requestProblem(400,"invalid_member_role")}
				n,err=q.ChangeWorkspaceMemberRole(ctx,db.ChangeWorkspaceMemberRoleParams{WorkspaceID:id,UserID:target,Role:req.Role})
			case "remove_member":
				n,err=q.RemoveWorkspaceMember(ctx,db.RemoveWorkspaceMemberParams{WorkspaceID:id,UserID:target})
				if err==nil&&n==1{err=q.RevokeWorkspaceUserGrants(ctx,db.RevokeWorkspaceUserGrantsParams{WorkspaceID:id,UserID:target})}
			case "transfer":
				n,err=q.RemoveWorkspaceMember(ctx,db.RemoveWorkspaceMemberParams{WorkspaceID:id,UserID:target})
				if err!=nil{return nil,err};if n!=1{return nil,requestProblem(409,"workspace_changed")}
				n,err=q.TransferWorkspaceOwner(ctx,db.TransferWorkspaceOwnerParams{ID:id,TargetID:target})
				if err!=nil{return nil,err};if n!=1{return nil,requestProblem(409,"workspace_changed")}
				n,err=q.AddWorkspaceMember(ctx,db.AddWorkspaceMemberParams{WorkspaceID:id,UserID:s.UserID,Role:"editor"})
			}
		case "leave":
			if kind!="team"||current=="owner"{return nil,requestProblem(409,"transfer_ownership_first")}
			n,err=q.RemoveWorkspaceMember(ctx,db.RemoveWorkspaceMemberParams{WorkspaceID:id,UserID:s.UserID})
			if err==nil&&n==1{err=q.RevokeWorkspaceUserGrants(ctx,db.RevokeWorkspaceUserGrantsParams{WorkspaceID:id,UserID:s.UserID})}
		case "revoke_team_sessions":
			if kind!="team"{return nil,requestProblem(400,"invalid_workspace_action")}
			if err:=q.RevokeWorkspaceUserGrants(ctx,db.RevokeWorkspaceUserGrantsParams{WorkspaceID:id,UserID:s.UserID});err!=nil{return nil,err}
			return map[string]string{"status":"team_sessions_revoked"},nil
		case "leave_and_delete":
			if kind!="team"||current!="owner"{return nil,requestProblem(403,"workspace_forbidden")}
			n,err=q.DeleteConfirmedEmptyTeam(ctx,db.DeleteConfirmedEmptyTeamParams{ID:id,Name:req.Name,OwnerUserID:s.UserID})
			if err==nil&&n!=1{return nil,requestProblem(409,"team_name_or_membership_changed")}
		case "delete":
			count,e:=q.CountWorkspaceMembers(ctx,id);if e!=nil{return nil,e}
			if count!=0{return nil,requestProblem(409,"workspace_has_members")}
			n,err=q.DeleteWorkspace(ctx,id)
		default:return nil,requestProblem(400,"invalid_workspace_action")
		}
		if err!=nil{return nil,err};if n!=1{return nil,requestProblem(409,"workspace_changed")}
		return map[string]string{"status":"workspace_updated"},nil
	})
}
func (a *authService) respondWorkspaceInvitation(w http.ResponseWriter,r *http.Request) {
	id,ok:=workspaceID(r.PathValue("id"));if !ok {writeStatus(w,400,"invalid_invitation");return}
	var req struct {Action string `json:"action"`}
	if !readAuthJSON(w,r,&req){return}
	if req.Action!="accept"&&req.Action!="decline"{writeStatus(w,400,"invalid_invitation");return}
	a.workspaceRequest(w,r,"workspace_invitation",func(ctx context.Context,q *db.Queries,s db.Session)(any,error){
		workspace,err:=q.GetInvitationWorkspace(ctx,db.GetInvitationWorkspaceParams{ID:id,UserID:s.UserID});if err!=nil{return nil,err}
		if _,err=q.LockWorkspace(ctx,workspace);err!=nil{return nil,err}
		if req.Action=="accept" {
			n,err:=q.AcceptWorkspaceInvitation(ctx,db.AcceptWorkspaceInvitationParams{ID:id,WorkspaceID:workspace,UserID:s.UserID})
			if err!=nil{return nil,err};if n!=1{return nil,requestProblem(409,"invitation_expired_or_changed")}
		}
		n,err:=q.RemoveMyInvitation(ctx,db.RemoveMyInvitationParams{ID:id,UserID:s.UserID})
		if err!=nil{return nil,err};if n!=1{return nil,requestProblem(409,"invitation_expired_or_changed")}
		status:="invitation_declined";if req.Action=="accept"{status="invitation_accepted"};return map[string]string{"status":status},nil
	})
}

// Issue once for a team/session, bounded by the original authentication time.
// Membership, session and grant must all remain valid. No sliding team TTL.
func (a *authService) enterWorkspace(w http.ResponseWriter,r *http.Request) {
	id,ok:=workspaceID(r.PathValue("id"));if !ok {writeStatus(w,400,"invalid_workspace");return}
	a.workspaceRequest(w,r,"workspace_enter",func(ctx context.Context,q *db.Queries,s db.Session)(any,error){
		role, err := workspaceMembership(ctx, q, id, s.UserID)
		if err != nil { return nil, err }
		kind, err := q.GetWorkspaceKind(ctx, id)
		if err != nil { return nil, err }
		switch kind {
		case "personal":
			if role != "owner" { return nil, requestProblem(http.StatusNotFound, "workspace_not_found") }
			return map[string]string{"status":"workspace_access_active"}, nil
		case "team":
			// Continue to the non-renewable team grant checks.
		default:
			return nil, requestProblem(http.StatusNotFound, "workspace_not_found")
		}
		_,err=q.IssueWorkspaceGrant(ctx,db.IssueWorkspaceGrantParams{WorkspaceID:id,SessionID:s.ID})
		if err!=nil{return nil,err}
		deadline,err:=q.GetActiveWorkspaceGrantDeadline(ctx,db.GetActiveWorkspaceGrantDeadlineParams{WorkspaceID:id,SessionID:s.ID})
		if errors.Is(err,pgx.ErrNoRows){return nil,requestProblem(403,"team_access_expired")}
		if err!=nil{return nil,err}
		return map[string]any{"status":"workspace_access_active","teamAccessExpiresAt":deadline.Time},nil
	})
}
