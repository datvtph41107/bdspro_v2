# IAM final source handoff — 2026-12-01

## Scope and evidence
Original SEC-00 baseline plus SEC-01–07 remain the scope. Postman is an experience reference, not proof of its storage/crypto/internal authorization. Earlier recorded observation: signup with username/email/password, six-digit verification, ten-minute expiry, optional Google signup, "I've Verified My Account", explicit sign-in, Continue, Stay signed in 30 days inactivity, short session 30 minutes inactivity, password reset by email link, optional authenticator/recovery and session revocation. BDSPro's decisions: verify-first, username immutable, display name only in authenticated onboarding, narrow Gmail association, no arbitrary email merge, current and new mailbox for Google-only email change, 90-day remembered absolute cap, 12-hour independent team grant. No phone OTP, visitor or property/listing implementation in IAM scope. Source docs: RQ-IAM-MASTER-FLOW.md, RQ-IAM-SECURITY-POLICY.md, RQ-IAM-SEC05.md. Original screenshots are not reattached in this handoff; observations are from prior research notes.

## Canonical time policy (server authority)
| Capability | Deadline / condition |
|---|---|
| Email registration code/link | 10m from issuance, same browser; code max 5 incorrect per issue |
| Resend | 60s cooldown; pending resends available until 24h from most recent send; new code/link invalidate old; cleanup does not remove pending at 10m |
| Verified receipt | 24h, not an authenticated session |
| Google OAuth state | 10m, browser + PKCE, consume once |
| Password reset | 30m link, single use; no session issued |
| Reauthentication proof | 5m, purpose/session bound, capped by session |
| Email change | 10m mailbox proof, session bound |
| MFA pending enrollment/login proof | 5m; TOTP 30s and +/-1 step, monotonic replay; shared five verification attempts per five minutes |
| Short account session | 30m idle / 12h absolute |
| New remembered account session | 30d idle / 90d absolute |
| Old remembered | Original 24h idle / 7d absolute; never extend existing deadline during migration |
| Team access | min(account absolute, authenticated_at + 12h), independently revocable |
| Invitation | 7d, bound to existing canonical user ID |
| Deletion guard | 10m for unmapped Google re-admission |
| Account data export | sign-in within 5m and recorded existing factor if MFA enabled |
| Security history | most recent 100 committed events in 30d; provisional retention |
| HTTP runtime | HTTP ReadTimeout 15s, WriteTimeout SMTP timeout + 15s; config ReadHeader/Idle/Shutdown, not user session TTL |

UI countdown is advisory; persisted deadline is the decision. Registration responses include expiresAt, resendUntil and retryAfter; status/resend share canonical timing. Cleanup every 5m bounded batches is not access control.

## Source implementation boundaries
- SEC-00: schema through 29, SQL query sources and provisional bindings, regenerate via make sqlc. Historical SQLC parity through 23 only.
- SEC-01/02: issueSession and active_sessions authority, explicit second_factor and idle_timeout_seconds (28), historical evidence unknown, selected cookie must match session ID, server-side expiry/renew/revoke; React stores only session metadata, registration browser proof separately. Local bearer only; deployed cookie/CSRF and explicit same-host TLS proxy.
- SEC-03/04: three-field registration; verified admission, explicit login, Google subject, password reset link; username/display name separate; provider link/unlink and email/password change, reauth. New credentials reject obvious predictable passwords and optional local corpus, existing login unaffected. Keep Argon2id 19MiB/t2/p1; no speculative hash-cost upgrade without measured capacity; parameter migration requires future dual-reader and rehash design.
- SEC-05: optional QR/manual TOTP; MFA before issueSession, replay/budget/recovery; sensitive operations consume fresh factor. Keyring validation/rotation. No automated lost-all-factor bypass. Existing factor or recovery code only; support recovery requires an approved identity-proofing and escalation policy; no administrator bypass shipped.
- SEC-06: SMTP TLS, rate budgets in Postgres, bounded cleanup, trusted proxy, security events (29) committed in same transaction via DB triggers, explicit recovery regeneration event, rejected request log. No credential or raw URL in logs. Audit user ID is pseudonymous personal data; 30d is an engineering proposal not legal retention mandate. Recent history is not tamper-proof or complete incident forensics.
- SEC-07: team/personal workspace role check inside transaction, independent grant; account deletion requires password + existing MFA, ownership/membership resolved first; new identity on re-registration. Own IAM export only, recent sign-in required; not a full data-subject request system. No property/listing resources yet, policy integration remains required when built. Do not infer business-specific permission or data deletion policy from Postman.
- Code organization: retain monolith flat packages, canonical helpers and query boundary; no speculative framework refactor. AccountData, Workspaces, MFA components separate from main React orchestration. New code reviewed statically only.

## Security standards and legal release gates
References: https://pages.nist.gov/800-63-4/sp800-63b.html ; https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html ; https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html ; https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html ; https://chinhphu.vn/?docid=214590&pageid=27160&typegroupid=3 .
BDSPro consumer policy retains 30/90d; this is not a NIST AAL2 certification. Short-lived proofs and team grant scope sensitive actions; no claim TOTP is phishing resistant. Provide vetted blocklist for real deployment; built-in list is small. Password verification parameters remain current; no compromised-corpus guarantee.
Vietnam personal-data obligations depend on actual controller, purpose, recipients, transfers, retention, lawful basis. Approved privacy notice, terms, consent by purpose where required, withdrawal/restriction and request-handling channel, incident response and backup/deletion reconciliation remain operator/business/legal decisions. Do not add blanket consent or fabricate contact details. IAM export and deletion are technical controls only. Before commercial release approve data inventory, retention and rights process, external provider contracts, actual legal texts and processing/transfer assessment. No claim compliance.

## Local handoff (no commands executed by assistant)
Stop old binary. Pull dev only after inspecting git status. Preserve existing .env and DB; compare .env.example. Start PostgreSQL and Mailpit, local frontend origin and callback. Run make sqlc, make migratev, make migrateup, make migratev (target 29), make build, make server. In separate terminal frontend npm ci then npm run dev. No automatic Actions on dev. Existing old test files retained; some historical expectations no longer match updated contracts. Do not run migrations on a retained production DB before backup and manual review. If SQLC generation changes binding types, review compiler errors against query source, do not edit generated files arbitrarily.
Manual acceptance order: config/DB/schema -> signup three fields -> code and link / receipt / expiry/resend -> sign-in and onboarding -> Continue/switch/logout/session durations -> Google first/linked/unlinked -> reset/change password -> email change -> MFA opt-in and recovery -> session revocation -> workspace invite/roles/grants -> data export/history -> delete/re-register -> real provider/HTTPS/restore in isolated environment. Capture request/response status, canonical ID, affected rows and expiry, redact credentials. No build, test, migration, provider calls or deployment performed. Code present does not establish runtime correctness or legal/production readiness.
