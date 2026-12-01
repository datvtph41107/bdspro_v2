// Provisional binding; regenerate from db/query/account_lifecycle.sql using make sqlc.
package db

import "context"

const deletePersonalWorkspaces = `-- name: DeletePersonalWorkspaces :exec
DELETE FROM workspaces WHERE owner_user_id=$1::bigint AND kind='personal'
`

func (q *Queries) DeletePersonalWorkspaces(ctx context.Context, userId int64) error {
	_,err:=q.db.Exec(ctx,deletePersonalWorkspaces,userId)
	return err
}

const deleteAccountOAuthRequests = `-- name: DeleteAccountOAuthRequests :exec
DELETE FROM google_oauth_requests WHERE session_hash IN (SELECT token_hash FROM sessions WHERE user_id=$1::bigint)
`

func (q *Queries) DeleteAccountOAuthRequests(ctx context.Context, userId int64) error {
	_,err:=q.db.Exec(ctx,deleteAccountOAuthRequests,userId)
	return err
}

const deleteAccountOAuthMappings = `-- name: DeleteAccountOAuthMappings :exec
DELETE FROM user_oauth_accounts WHERE user_id=$1::bigint
`

func (q *Queries) DeleteAccountOAuthMappings(ctx context.Context, userId int64) error {
	_,err:=q.db.Exec(ctx,deleteAccountOAuthMappings,userId)
	return err
}

const deleteAccountProfile = `-- name: DeleteAccountProfile :exec
DELETE FROM user_profiles WHERE user_id=$1::bigint
`

func (q *Queries) DeleteAccountProfile(ctx context.Context, userId int64) error {
	_,err:=q.db.Exec(ctx,deleteAccountProfile,userId)
	return err
}

const deleteAccountSessions = `-- name: DeleteAccountSessions :exec
DELETE FROM sessions WHERE user_id=$1::bigint
`

func (q *Queries) DeleteAccountSessions(ctx context.Context, userId int64) error {
	_,err:=q.db.Exec(ctx,deleteAccountSessions,userId)
	return err
}

const deleteCanonicalUser = `-- name: DeleteCanonicalUser :execrows
DELETE FROM users WHERE id=$1::bigint
`

func (q *Queries) DeleteCanonicalUser(ctx context.Context, id int64) (int64,error) {
	tag,err:=q.db.Exec(ctx,deleteCanonicalUser,id)
	return tag.RowsAffected(),err
}

const putAccountDeletionGuard = `-- name: PutAccountDeletionGuard :exec
INSERT INTO account_deletion_guards(identity_hash,expires_at) VALUES($1::bytea,statement_timestamp()+interval '10 minutes')
ON CONFLICT(identity_hash) DO UPDATE SET expires_at=EXCLUDED.expires_at
`

func (q *Queries) PutAccountDeletionGuard(ctx context.Context, identityHash []byte) error {
	_,err:=q.db.Exec(ctx,putAccountDeletionGuard,identityHash)
	return err
}

const accountDeletionGuardActive = `-- name: AccountDeletionGuardActive :one
SELECT EXISTS(SELECT 1 FROM account_deletion_guards WHERE identity_hash=$1::bytea AND expires_at>statement_timestamp()) AS active
`

func (q *Queries) AccountDeletionGuardActive(ctx context.Context, identityHash []byte) (bool,error) {
	var result bool
	err:=q.db.QueryRow(ctx,accountDeletionGuardActive,identityHash).Scan(&result)
	return result,err
}

