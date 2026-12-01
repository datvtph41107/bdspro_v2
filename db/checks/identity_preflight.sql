-- Read-only aggregate checks; run before version 9 on a stopped application.
-- Every violation_count must be zero. This is not a repair script.
BEGIN TRANSACTION READ ONLY;

SELECT 'users_noncanonical_email' AS check_name, count(*) AS violation_count
FROM users WHERE email = '' OR email <> lower(btrim(email))
UNION ALL
SELECT 'users_duplicate_email', count(*) FROM (
    SELECT lower(btrim(email)) FROM users
    GROUP BY lower(btrim(email)) HAVING count(*) > 1
) AS d
UNION ALL
SELECT 'oauth_duplicate_subject', count(*) FROM (
    SELECT provider, provider_user_id FROM user_oauth_accounts
    GROUP BY provider, provider_user_id HAVING count(*) > 1
) AS d
UNION ALL
SELECT 'oauth_duplicate_user_provider', count(*) FROM (
    SELECT user_id, provider FROM user_oauth_accounts
    GROUP BY user_id, provider HAVING count(*) > 1
) AS d
UNION ALL
SELECT 'oauth_orphan_user', count(*) FROM user_oauth_accounts o
LEFT JOIN users u ON u.id = o.user_id WHERE u.id IS NULL
UNION ALL
SELECT 'registration_noncanonical_email', count(*) FROM email_verifications
WHERE email = '' OR email <> lower(btrim(email))
UNION ALL
SELECT 'registration_duplicate_email', count(*) FROM (
    SELECT lower(btrim(email)) FROM email_verifications
    GROUP BY lower(btrim(email)) HAVING count(*) > 1
) AS d;

ROLLBACK;
