-- Removing this binding requires a coordinated application rollback and
-- forced reauthentication. Never restore the old per-session-cookie transport
-- on a live deployment with legacy credentials still present.
DROP TABLE browser_contexts;
