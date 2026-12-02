// Provisional SQLC binding: regenerate locally with make sqlc.
package db

import "context"

const recordRecoveryRegeneration = `-- name: RecordRecoveryRegeneration :exec
INSERT INTO security_events(user_id,event) VALUES($1::bigint,'mfa.recovery_regenerated')`
func(q *Queries) RecordRecoveryRegeneration(ctx context.Context,id int64) error { _,err:=q.db.Exec(ctx,recordRecoveryRegeneration,id);return err }

const getOwnSecurityHistory = `-- name: GetOwnSecurityHistory :one
SELECT COALESCE(jsonb_agg(jsonb_build_object('event',e.event,'occurredAt',e.occurred_at) ORDER BY e.occurred_at DESC,e.id DESC),'[]'::jsonb)::jsonb AS data
FROM (SELECT id,event,occurred_at FROM security_events WHERE user_id=$1::bigint AND occurred_at>=statement_timestamp()-interval '30 days' ORDER BY occurred_at DESC,id DESC LIMIT 100) e`
func(q *Queries) GetOwnSecurityHistory(ctx context.Context,id int64) ([]byte,error) {var data []byte;err:=q.db.QueryRow(ctx,getOwnSecurityHistory,id).Scan(&data);return data,err}

const getOwnAccountExport = `-- name: GetOwnAccountExport :one
SELECT jsonb_build_object(
  'account',jsonb_build_object('id',u.id::text,'email',u.email,'username',COALESCE(u.username,''),'displayName',u.display_name,'createdAt',u.created_at,'emailVerifiedAt',u.email_verified_at,'passwordConfigured',u.password_hash IS NOT NULL),
  'profile',COALESCE((SELECT jsonb_build_object('occupation',p.occupation,'completedAt',p.completed_at,'isPublic',p.is_public,'bio',p.bio,'website',p.website,'twitterUsername',p.twitter_username,'githubUsername',p.github_username) FROM user_profiles p WHERE p.user_id=u.id),'null'::jsonb),
  'notificationPreferences',COALESCE((SELECT jsonb_agg(jsonb_build_object('topic',n.topic,'channel',n.channel,'enabled',n.enabled) ORDER BY n.topic,n.channel) FROM notification_preferences n WHERE n.user_id=u.id),'[]'::jsonb),
  'signInMethods',COALESCE((SELECT jsonb_agg(jsonb_build_object('provider',o.provider,'connectedAt',o.created_at)) FROM user_oauth_accounts o WHERE o.user_id=u.id),'[]'::jsonb),
  'sessions',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',s.id::text,'method',s.auth_method,'secondFactor',s.second_factor,'createdAt',s.created_at,'lastSeenAt',s.last_seen_at,'idleExpiresAt',s.idle_expires_at,'expiresAt',s.expires_at,'revokedAt',s.revoked_at,'userAgent',s.user_agent) ORDER BY s.created_at DESC) FROM sessions s WHERE s.user_id=u.id),'[]'::jsonb),
  'workspaces',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',w.id::text,'name',w.name,'kind',w.kind,'tagline',w.tagline,'logoColor',w.logo_color,'role',CASE WHEN w.owner_user_id=u.id THEN 'owner' ELSE m.role END)) FROM workspaces w LEFT JOIN workspace_memberships m ON m.workspace_id=w.id AND m.user_id=u.id WHERE w.owner_user_id=u.id OR m.user_id IS NOT NULL),'[]'::jsonb),
  'mfaEnabled',EXISTS(SELECT 1 FROM user_totp_credentials c WHERE c.user_id=u.id),
  'exportedAt',statement_timestamp()
)::jsonb AS data
FROM sessions current_session JOIN users u ON u.id=current_session.user_id
WHERE current_session.id=$1::bigint
AND current_session.id IN (SELECT id FROM active_sessions)
AND current_session.authenticated_at>statement_timestamp()-interval '5 minutes'
AND (NOT EXISTS(SELECT 1 FROM user_totp_credentials c WHERE c.user_id=u.id)
 OR current_session.second_factor IN ('totp','recovery'))`
func(q *Queries) GetOwnAccountExport(ctx context.Context,id int64) ([]byte,error) {var data []byte;err:=q.db.QueryRow(ctx,getOwnAccountExport,id).Scan(&data);return data,err}
