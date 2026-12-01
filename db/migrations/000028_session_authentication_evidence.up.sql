BEGIN;
-- Do not infer historical factor success. The old issuance path did not store it.
ALTER TABLE sessions ADD COLUMN second_factor TEXT NOT NULL DEFAULT 'unknown'
    CHECK (second_factor IN ('unknown','none','totp','recovery'));
ALTER TABLE sessions ADD COLUMN idle_timeout_seconds INTEGER NOT NULL DEFAULT 86400
    CHECK (idle_timeout_seconds IN (1800,86400,2592000));
UPDATE sessions SET idle_timeout_seconds = CASE
    WHEN session_mode='short' THEN 1800
    WHEN session_mode='remembered' AND expires_at=created_at+interval '2160 hours' THEN 2592000
    ELSE 86400 END;
-- Existing deadlines are not extended or recomputed.
COMMIT;
