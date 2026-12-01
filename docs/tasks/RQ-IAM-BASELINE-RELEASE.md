# IAM baseline delivery — revised scope 2026-12-01

Decision: user approved prioritizing the existing email/password, username, display name, Google and session journeys over expanding optional MFA. Source baseline 7782c60e411d0a5a60abe1468b3dc4d43deadaf6; [CI 46654960436](https://github.com/datvtph41107/bdspro_v2/actions/runs/46654960436), job 142668812802, successful (HTTP 1.97s, Chromium 8.10s, manual authenticator enrollment). Keep MFA migrations 20–23, tested enforcement and private lifecycle handlers; no new enrollment, QR, regeneration/disable UI or key rotation now. Do not bypass an existing active credential. No production approval or migration rollback. Historical 18/34 tracker remains historical acceptance count; five SEC-05 items deferred, eleven other not-PASS items retain their prior status. Baseline release is a separate scope, not 34/34.

## Intent / concrete journeys

| Journey | Expected behavior | Source |
|---|---|---|
| Email signup | Pending registration; verify mailbox with code/link, then explicit sign in | user.go, registration_verification.go |
| Username/email sign in | Both identifiers resolve the same canonical users.id | user.go, username.go |
| Display name | Mutable presentation label, non-unique, never login identifier; explicit signup display name separate from username; onboarding/profile can change it | frontend/src/main.jsx, profile.go |
| Google-first | Verified authoritative provider identity creates user; no local signup OTP; name from provider subject to existing fallback; username assigned during onboarding | google.go, profile.go |
| Password then Google | Narrow eligible verified Gmail association or explicit password-authenticated link; preserve users.id; no silent merge of unrelated identities | google.go, sign_in_methods.go |
| Google then password | Recovery/setup for existing verified mailbox sets local password; no second user | password_recovery.go |
| Continue/switch/logout | Server-authoritative session, browser registry metadata only; independent tabs, session revoke | session.go, session_transport.go, frontend/src/session-store.js |
| Change email/password | Purpose/session-bound proof, mailbox verification as applicable; revoke old sessions per policy | account_security.go, email_change.go, email_change_reauth.go |
| Guest/resource access | Not implied by authentication; validate actual property ownership and membership separately | SEC-07 |

## Active delivery queue (one bounded increment at a time)

| ID | Intent / scope | Acceptance | State |
|---|---|---|---|
| IAM-B01 | Environment contract | local works without provider keys; deployed dev/production reject HTTP origin, wrong callback, plaintext SMTP, exposed backend binding; local-only Mailpit UI | PASS (configuration gate only) |
| IAM-B02 | Verify existing signup/profile UX and display-name contract | Separate label and login identifier; signup verification through actual browser/loopback SMTP, correct duplicate/invalid inputs, same user across profile edits | PASS (scoped browser gate) |
| IAM-B03 | Live Google OAuth and real mail in isolated deployed dev | exact redirect; actual external mail; tested signup/signin/link/unlink/reset/continue, same user ID; dedicated dev config | BLOCKED until provider setup |
| IAM-B04 | Deployment & session/abuse/retention | HTTPS ingress, real IP handling, bounded logging, rate budgets, backup/restore, migration and rollback, session lifetime and bearer decision | PENDING |
| IAM-B05 | Baseline release review | approved environment, no secrets in Git, tested permissions for exposed self endpoints, rollback/monitoring, main workflow reconciliation | PENDING |
| IAM-B06 | Resource/organization authorization | validate property/listing workflow, ownership and team membership; independent deletion/retention decisions | PENDING |

## IAM-B01 — environment decisions and limits

APP_ENV is local (default for existing development), dev (deployed nonproduction), or production. Git branch names do not select runtime environment. Explicitly configure APP_ENV outside local. Local uses Vite :3000 and Go :8080 with Mailpit loopback, optional Google client. Deployed environments use a distinct HTTPS origin, reverse proxy/static frontend and same-host loopback Go listener, existing authenticated implicit TLS SMTP (port 465 typical), and Google web application credentials. Do not expose Go directly or use Vite preview for public ingress. Require Google redirect exactly FRONTEND_URL + /auth/google/callback, including local. This prevents mismatched callback origin/path; it does not prove provider configuration or TLS is working. Same-host topology and requiring both providers are deliberate initial choices for this product journey; revisit when hosting or provider actually requires another topology or STARTTLS. Do not invent production domain or credentials. Separate databases, OTP keys, OAuth clients and SMTP sender credentials per environment, outside Git; runtime cannot prove separation across hosts. Explicit APP_ENV, FRONTEND_URL and environment injection at deployment are operator responsibilities. No real secret requested or stored. Never set local mode on a public service.

| Setting | Local | Deployed dev | Production |
|---|---|---|---|
| APP_ENV | local | dev | production |
| HTTP_ADDR | 127.0.0.1:8080 | loopback IP:port | loopback IP:port |
| FRONTEND_URL | http://localhost:3000 | own HTTPS origin | separate HTTPS origin |
| DATABASE_URL | local bdspro | isolated dev DB | isolated production DB |
| SMTP_TLS_MODE | none, loopback only | implicit/authenticated | implicit/authenticated |
| Google | optional | configured dev client | separate production client |
| AUTH_OTP_KEY | generated locally | independent secret | independent secret |
| MFA enrollment | unavailable | unavailable | unavailable |

No production reverse proxy or database has been provisioned in this change. Remote DB TLS, trusted proxy/IP, rate limit, SMTP sender/domain policy, external acceptance, frontend asset deployment and backup/restore remain IAM-B03/B04; passing configuration unit tests cannot close them. Keep current session lifetime (short 30m/12h, remembered 24h/7d) pending actual UX/risk review; no arbitrary extension. Main untouched; root legacy control documents require explicit reconciliation before promotion.

## IAM-B02 — signup/display name and Continue candidate

IAM-B01 baseline [46656553553](https://github.com/datvtph41107/bdspro_v2/actions/runs/46656553553), job 142674485370 at 47fa61fede74ef85981134aecdf506567885c3bd SUCCESS, config contract and Chromium regression 8.47s. No provider or deployment acceptance.

Surface: signup sent username as displayName, and profile save updated React state/remembered account optimistically without refreshing selected-session registry display name. Root: UI conflated identity handle with presentation label and did not read authoritative profile after mutation. Decision: explicit required display name in signup form (existing API field; preserve backend fallback for older clients), mutable label and immutable username remain separate. No schema or auth policy change. applyProfile scopes server response to selected canonical ID/email, updates verified selected registry metadata without changing session identity, then refreshes display state. Profile save re-reads server; if read fails, safe to retry idempotent save. Other session metadata refreshed when selected and profile read, not a cross-tab real-time profile synchronization promise. Remove remaining local-only notice on deployed UI. Registration uses existing verify-first/code-or-link policy and explicit login; no auto session. Signup Stay signed in applies to Google signup; direct email registration has no session. UI now explains that explicit email login chooses mode. Existing password/Google linking rules unchanged.

Disposable browser gate extends actual SMTP sink to validate registration multipart verification link and uses new synthetic recipient. Test signup form submits distinct username/name, preverify login denied, mailbox link verification and original tab receipt, no cookie before explicit login, onboarding, display name edit, same user ID and username, Continue metadata/reload, uppercase username login, duplicate email and username rejection. Test-only mailbox never relays. Candidate CI pending; code-path OTP, resend, race and expiry retain existing HTTP acceptance; browser code entry/resend, live Google/SMTP and deploy acceptance not established by this test. MFA expansion remains deferred, no public activation change, main untouched, no new migration/dependency. Historical 18/34 retained; release queue B01 PASS, B02 CODE, B03 next with provider inputs, B04-B06 pending.

## Full scope restoration

The user explicitly requested completion of all original SEC milestones. Earlier deferral of MFA expansion is superseded; the baseline queue complements, does not replace, the full 34-item tracker. IAM-B02 scoped PASS in 46658238961. Continue SEC-05 recovery management and disable UI candidate with private routes; external provider/production gates remain blocked pending real environment. See SEC tracker. No change to current release safety.

## Final signup and remembered-session decision (code-only)

User explicitly requires three fields at email signup: username, email, password. The request rejects unknown fields; username required/canonical, display name stored as empty placeholder until authenticated onboarding writes it. Existing accounts and existing pending registration rows unchanged; new email signup does not derive a display name from username. Google profile may provide a name suggestion as before; user completes onboarding. Username remains immutable once assigned. No display name supplied in signup request. Postman reference: https://learning.postman.com/docs/getting-started/installation/account/sign-up-for-postman/; Change Email exists https://learning.postman.com/docs/getting-started/installation/account/settings/ (SCIM enterprise admin exception). BDSPro retains current password + existing factor, new-mailbox link, Google-only dual mailbox and same-ID revocation policy; no claim of identical Postman internals.

SEC-02.R04: new remembered sessions use fixed elapsed 720h idle / 2160h absolute (30/90 days), short 30m/12h unchanged. Persisted issuance timestamps identify the immutable 90-day cohort; old remembered/legacy retain 24h renewal and old absolute cap. No existing rows extended, no new column. Activity never revives expired/revoked sessions. 90-day cap is BDSPro design decision, not Postman evidence. Query and provisional generated binding updated together; run make sqlc locally. Correct QR vendor default import from pinned module. No test/build/action executed; old tests describe earlier API and durations. New code requires local verification, no production approval.
