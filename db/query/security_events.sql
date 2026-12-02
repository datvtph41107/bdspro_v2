-- name: RecordRecoveryRegeneration :exec
INSERT INTO security_events(user_id,event) VALUES(sqlc.arg(user_id)::bigint,'mfa.recovery_regenerated');

-- name: GetOwnSecurityHistory :one
SELECT COALESCE(jsonb_agg(jsonb_build_object('event',e.event,'occurredAt',e.occurred_at) ORDER BY e.occurred_at DESC,e.id DESC),'[]'::jsonb)::jsonb AS data
FROM (SELECT id,event,occurred_at FROM security_events WHERE user_id=sqlc.arg(user_id)::bigint AND occurred_at>=statement_timestamp()-interval '30 days' ORDER BY occurred_at DESC,id DESC LIMIT 100) e;

-- name: GetOwnAccountExport :one
WITH active_sessions AS (
    SELECT s.id, s.user_id, s.token_hash
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp()
      AND s.idle_expires_at > statement_timestamp()
      AND u.email_verified_at IS NOT NULL
)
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
WHERE current_session.id=sqlc.arg(session_id)::bigint
AND current_session.id IN (SELECT id FROM active_sessions)
AND current_session.authenticated_at>statement_timestamp()-interval '5 minutes'
AND (NOT EXISTS(SELECT 1 FROM user_totp_credentials c WHERE c.user_id=u.id)
 OR current_session.second_factor IN ('totp','recovery'));

-- name: RecordSecurityEvent :exec
-- Application callers supply fixed event names, never request data.
INSERT INTO security_events (user_id, event) VALUES (sqlc.arg(user_id)::bigint, sqlc.arg(event)::text);
