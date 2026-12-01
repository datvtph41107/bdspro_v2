DO $test$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM users u JOIN password_reset_links p ON p.user_id=u.id
        WHERE u.email='recovery-retirement@example.invalid' AND u.username='recovery_retirement'
        AND u.password_hash='synthetic-fixture' AND p.token_hash=decode(repeat('e4',32),'hex')
        AND p.expires_at=p.sent_at+interval '30 minutes'
        AND p.expires_at>statement_timestamp()
    ) THEN RAISE EXCEPTION 'current reset link or user lost/changed'; END IF;
    IF NOT EXISTS (
        SELECT 1 FROM active_sessions a JOIN sessions s ON s.id=a.id JOIN users u ON u.id=a.user_id
        WHERE u.email='recovery-retirement@example.invalid' AND a.token_hash=decode(repeat('e5',32),'hex')
        AND s.session_mode='short' AND s.idle_expires_at=s.created_at+interval '30 minutes'
        AND s.expires_at=s.created_at+interval '12 hours'
    ) THEN RAISE EXCEPTION 'active session lost'; END IF;
    IF NOT EXISTS (
        SELECT 1 FROM email_verifications WHERE email='recovery-retirement-pending@example.invalid'
        AND username='recovery_pending' AND code_mac=decode(repeat('e7',32),'hex')
        AND browser_hash=decode(repeat('e6',32),'hex') AND link_hash=decode(repeat('e8',32),'hex')
        AND expires_at=sent_at+interval '10 minutes'
    ) THEN RAISE EXCEPTION 'pending registration proof lost/changed'; END IF;
    RAISE NOTICE 'PASS: recovery retirement preserves live reset link, user, session and registration proof';
END $test$;
