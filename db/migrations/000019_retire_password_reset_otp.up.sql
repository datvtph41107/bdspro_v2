BEGIN;
-- Password recovery has accepted only password_reset_links since the
-- link-only cutover. Do not migrate or revive OTP-derived reset hashes.
DROP TABLE password_resets;
COMMIT;
