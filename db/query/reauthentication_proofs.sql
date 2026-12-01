-- name: IssueReauthenticationProof :execrows
INSERT INTO reauthentication_proofs (session_id, purpose, token_hash, expires_at)
SELECT id, sqlc.arg(purpose)::text, sqlc.arg(token_hash)::bytea,
    LEAST(sqlc.arg(expires_at)::timestamptz, s.expires_at, s.idle_expires_at)
FROM sessions s
WHERE id = sqlc.arg(session_id) AND id IN (SELECT id FROM active_sessions)
ON CONFLICT (session_id, purpose) DO UPDATE
SET token_hash = EXCLUDED.token_hash, expires_at = EXCLUDED.expires_at;

-- name: ConsumeReauthenticationProof :execrows
DELETE FROM reauthentication_proofs
WHERE session_id = sqlc.arg(session_id)
  AND purpose = sqlc.arg(purpose)
  AND token_hash = sqlc.arg(token_hash)
  AND expires_at > statement_timestamp()
  AND session_id IN (SELECT id FROM active_sessions);

-- name: DeleteUserReauthenticationProofs :exec
DELETE FROM reauthentication_proofs
WHERE session_id IN (SELECT id FROM sessions WHERE user_id = $1);
