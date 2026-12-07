package main

import (
    "context"
    "errors"
    "testing"

    db "github.com/bdspro/db/sqlc"
    "github.com/jackc/pgx/v5"
    "github.com/jackc/pgx/v5/pgxpool"
)

// Only called inside the existing disposable database gate. Roll back all
// synthetic rows; do not change the application's schema or production data.
func testWorkspaceInvitationContract(t *testing.T, ctx context.Context, pool *pgxpool.Pool) {
    t.Helper()
    tx, err := pool.Begin(ctx)
    if err != nil { t.Fatal("begin workspace fixture") }
    defer tx.Rollback(ctx)
    q := db.New(tx)
    user := func(email string) int64 {
        t.Helper()
        var id int64
        if err := tx.QueryRow(ctx, "INSERT INTO users(display_name,email,email_verified_at) VALUES ('Workspace lab',$1,statement_timestamp()) RETURNING id", email).Scan(&id); err != nil { t.Fatal("create workspace fixture user") }
        return id
    }
    owner, recipient := user("workspace-owner@example.invalid"), user("workspace-recipient@example.invalid")
    create := func(kind string) int64 {
        t.Helper()
        id, err := q.CreateWorkspace(ctx, db.CreateWorkspaceParams{UserID:owner, Kind:kind, Name:"Fixture"})
        if err != nil { t.Fatal("create workspace fixture") }
        return id
    }
    team, personal := create("team"), create("personal")
    if _, err := q.LockWorkspace(ctx, team); err != nil { t.Fatal("lock team fixture") }
    if _, err := q.LockWorkspace(ctx, personal); err != nil { t.Fatal("lock personal fixture") }
    invite := func(workspace, target int64, role string, want int64) {
        t.Helper()
        n, err := q.PutWorkspaceInvitation(ctx, db.PutWorkspaceInvitationParams{WorkspaceID:workspace, UserID:target, Role:role})
        if err != nil || n != want { t.Fatal("unexpected invitation result") }
    }
    invite(personal,recipient,"viewer",0)
    invite(team,owner,"viewer",0)
    invite(team,recipient,"owner",0)
    invite(team,recipient,"viewer",1)
    invite(team,recipient,"editor",1)
    var validID, invalidID, personalID int64
    if err := tx.QueryRow(ctx,"SELECT id FROM workspace_invitations WHERE workspace_id=$1 AND user_id=$2",team,recipient).Scan(&validID); err != nil { t.Fatal("missing valid invitation") }
    malformed := func(workspace int64, role string, id *int64) {
        t.Helper()
        if err := tx.QueryRow(ctx,"INSERT INTO workspace_invitations(workspace_id,user_id,role,expires_at) VALUES ($1,$2,$3,statement_timestamp()+interval '1 day') RETURNING id",workspace,recipient,role).Scan(id); err != nil { t.Fatal("create malformed fixture") }
    }
    malformed(team,"owner",&invalidID)
    malformed(personal,"viewer",&personalID)
    for _, id := range []int64{invalidID,personalID} {
        if _, err := q.GetInvitationWorkspace(ctx,db.GetInvitationWorkspaceParams{ID:id,UserID:recipient}); !errors.Is(err,pgx.ErrNoRows) { t.Fatal("ineligible invitation resolved") }
    }
    if rows, err := q.ListMyInvitations(ctx,recipient); err != nil || len(rows)!=1 { t.Fatal("recipient list includes ineligible invitations") }
    if rows, err := q.ListWorkspaceInvitations(ctx,team); err != nil || len(rows)!=1 { t.Fatal("owner list includes ineligible invitations") }
    if n, err := q.AcceptWorkspaceInvitation(ctx,db.AcceptWorkspaceInvitationParams{ID:validID,WorkspaceID:team,UserID:recipient}); err != nil || n!=1 { t.Fatal("accept eligible invitation") }
    if role,err := q.GetWorkspaceRole(ctx,db.GetWorkspaceRoleParams{WorkspaceID:team,UserID:recipient}); err!=nil || role!="editor" { t.Fatal("wrong accepted role") }
    if rows, err := q.ListMyInvitations(ctx,recipient); err != nil || len(rows)!=0 { t.Fatal("membership must hide obsolete invitations") }
    invite(team,recipient,"viewer",0)
    if n, err := q.RemoveMyInvitation(ctx,db.RemoveMyInvitationParams{ID:validID,UserID:recipient}); err!=nil || n!=1 { t.Fatal("consume accepted invitation") }
    if _, err := tx.Exec(ctx,"UPDATE workspace_invitations SET expires_at=statement_timestamp()-interval '1 second' WHERE id=$1",invalidID); err != nil { t.Fatal("expire fixture") }
    if n, err := q.RemoveMyInvitation(ctx,db.RemoveMyInvitationParams{ID:invalidID,UserID:recipient}); err!=nil || n!=0 { t.Fatal("expired invitation must not report successful response") }
}

func testWorkspaceDeletionGuard(t *testing.T, ctx context.Context, pool *pgxpool.Pool) {
    t.Helper()
    tx, err := pool.Begin(ctx)
    if err != nil { t.Fatal("begin deletion fixture") }
    defer tx.Rollback(ctx)
    q := db.New(tx)
    user := func(email string) int64 {
        t.Helper()
        var id int64
        if err := tx.QueryRow(ctx, "INSERT INTO users(display_name,email,email_verified_at) VALUES ('Deletion lab',$1,statement_timestamp()) RETURNING id", email).Scan(&id); err != nil { t.Fatal("create deletion fixture user") }
        return id
    }
    owner, member := user("delete-owner@example.invalid"), user("delete-member@example.invalid")
    if _, err := q.LockUserForDeletion(ctx, owner); err != nil { t.Fatal("lock owner") }
    if _, err := q.LockUserForDeletion(ctx, member); err != nil { t.Fatal("lock member") }
    team, err := q.CreateWorkspace(ctx,db.CreateWorkspaceParams{UserID:owner,Kind:"team",Name:"Fixture"})
    if err != nil { t.Fatal("create team") }
    if _, err := q.LockWorkspace(ctx,team); err != nil { t.Fatal("lock team") }
    if n,err := q.AddWorkspaceMember(ctx,db.AddWorkspaceMemberParams{WorkspaceID:team,UserID:member,Role:"viewer"}); err!=nil || n!=1 { t.Fatal("add member") }
    for _, id := range []int64{owner,member} {
        if n, err := q.DeleteCanonicalUser(ctx,id); err!=nil || n!=0 { t.Fatal("identity with team reference must survive") }
    }
    if n,err := q.RemoveWorkspaceMember(ctx,db.RemoveWorkspaceMemberParams{WorkspaceID:team,UserID:member}); err!=nil || n!=1 { t.Fatal("remove member") }
    if _, err := tx.Exec(ctx,"INSERT INTO mfa_verification_budgets(user_id,attempts,window_ends_at) VALUES ($1,1,statement_timestamp()+interval '5 minutes')",member); err!=nil { t.Fatal("seed orphan budget") }
    if n,err := q.DeleteCanonicalUser(ctx,member); err!=nil || n!=1 { t.Fatal("delete unreferenced identity") }
    var count int64
    if err := tx.QueryRow(ctx,"SELECT count(*) FROM mfa_verification_budgets WHERE user_id=$1",member).Scan(&count);err!=nil || count!=0 { t.Fatal("orphan budget survives deletion") }
    if err := tx.QueryRow(ctx,"SELECT count(*) FROM workspaces WHERE id=$1 AND owner_user_id=$2",team,owner).Scan(&count);err!=nil || count!=1 { t.Fatal("team ownership changed on member deletion") }
}
