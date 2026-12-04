-- name: IssueReauthenticationProof :execrows
INSERT INTO reauthentication_proofs (session_id, purpose, token_hash, expires_at)
SELECT s.id, sqlc.arg(purpose)::text, sqlc.arg(token_hash)::bytea,
    LEAST(sqlc.arg(expires_at)::timestamptz, s.expires_at, s.idle_expires_at)
FROM sessions AS s JOIN users u ON u.id = s.user_id
WHERE s.id = sqlc.arg(session_id)
  AND s.revoked_at IS NULL
  AND s.expires_at > statement_timestamp()
  AND s.idle_expires_at > statement_timestamp()
  AND u.email_verified_at IS NOT NULL
ON CONFLICT (session_id, purpose) DO UPDATE
SET token_hash = EXCLUDED.token_hash, expires_at = EXCLUDED.expires_at;

-- name: ConsumeReauthenticationProof :execrows
DELETE FROM reauthentication_proofs AS p
WHERE p.session_id = sqlc.arg(session_id)
  AND p.purpose = sqlc.arg(purpose)
  AND p.token_hash = sqlc.arg(token_hash)
  AND p.expires_at > statement_timestamp()
  AND EXISTS (
      SELECT 1 FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = p.session_id
        AND s.revoked_at IS NULL
        AND s.expires_at > statement_timestamp()
        AND s.idle_expires_at > statement_timestamp()
        AND u.email_verified_at IS NOT NULL
  );

-- name: DeleteUserReauthenticationProofs :exec
DELETE FROM reauthentication_proofs AS p
WHERE p.session_id IN (SELECT s.id FROM sessions AS s WHERE s.user_id = $1);
