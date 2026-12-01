BEGIN TRANSACTION READ ONLY;
SELECT 'duplicate_token_hash' AS check_name, count(*) AS violation_count FROM (
    SELECT token_hash FROM sessions GROUP BY token_hash HAVING count(*) > 1
) d
UNION ALL
SELECT 'orphan_session', count(*) FROM sessions s LEFT JOIN users u ON u.id = s.user_id WHERE u.id IS NULL;
ROLLBACK;
