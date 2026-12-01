-- name: IssueReauthenticationProof :execrows
INSERT INTO reauthentication_proofs (session_id, purpose, token_hash, expires_at)
SELECT s.id, sqlc.arg(purpose)::text, sqlc.arg(token_hash)::bytea,
    LEAST(sqlc.arg(expires_at)::timestamptz, s.expires_at, s.idle_expires_at)
FROM sessions AS s
WHERE s.id = sqlc.arg(session_id) AND s.id IN (SELECT a.id FROM active_sessions AS a)
ON CONFLICT (session_id, purpose) DO UPDATE
SET token_hash = EXCLUDED.token_hash, expires_at = EXCLUDED.expires_at;

-- name: ConsumeReauthenticationProof :execrows
DELETE FROM reauthentication_proofs AS p
WHERE p.session_id = sqlc.arg(session_id)
  AND p.purpose = sqlc.arg(purpose)
  AND p.token_hash = sqlc.arg(token_hash)
  AND p.expires_at > statement_timestamp()
  AND p.session_id IN (SELECT a.id FROM active_sessions AS a);

-- name: DeleteUserReauthenticationProofs :exec
DELETE FROM reauthentication_proofs AS p
WHERE p.session_id IN (SELECT s.id FROM sessions AS s WHERE s.user_id = $1);
