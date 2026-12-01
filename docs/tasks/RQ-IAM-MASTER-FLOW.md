# RQ-IAM — Business and technical master flow
2026-12-01. Research scope, not commercial release approval. Source baseline 37ca03473099af24dee218b666d7f615696ce03d. Postman is a behavior comparator, not an internal architecture target. Source of technical verification: RQ-IAM-SECURITY-POLICY.md and RQ-IAM-SEC05.md. Global main routing remains unreconciled; no main promotion.

## Purpose
One stable local user ID across verified admission and sign-in methods. Separate admission, authentication, session continuity, account security, MFA, resource authorization, organization membership and deletion. Identity is not a credential; a valid session is not permission to every resource. Guest/visitor and progressive phone are research scope, not implemented capabilities in this repo.

```mermaid
flowchart TD
    V[Guest / public access] --> E[Email registration]
    V --> G[Google OAuth]
    E --> P[Pending registration]
    P --> C[Verify code or link]
    C --> U[Canonical verified user]
    G --> R[Resolve provider subject / safe association]
    R --> U
    U --> L[Email or username password / Google login]
    L --> M{MFA enabled?}
    M -->|No| S[Issue server session]
    M -->|Yes future| T[TOTP or single-use recovery code]
    T --> S
    S --> A[Continue / Switch / Logout / Revoke / Expire]
    S --> Q[Account security: password / email / methods / MFA]
    S --> Z[Authorization: user + resource + action]
    Z --> O[Personal ownership / Team / Workspace - future]
    Q --> D[Delete account / re-registration - future]
```

## Behavior and acceptance map
| Area | Confirmed implementation or policy | Remaining |
|---|---|---|
| Admission | Email verify-first, code/link 10m, resend 60s, browser-bound completion; no session on verification; Google authoritative verified admission without BDSPro OTP | live delivery, abuse and cleanup |
| Identity | Canonical users.id; username distinct from display name; Google subject; narrow one-time authoritative Gmail association; no arbitrary auto-merge | live Google |
| Session | Password/Google common issuance; short 30m idle/12h absolute, remembered 24h idle/7d absolute; HttpOnly cookie, explicit selector, same-origin checks; metadata-only React registry; per-device revoke and logout-all | 30d remembered and production ingress, legacy bearer review |
| Account security | Password recovery link 30m, reset revokes sessions; fresh purpose/session proof; password email change new mailbox and old alert; Google-only dual mailbox; explicit connect/unlink | additional factor proof once MFA enabled, live mail |
| MFA | TOTP/AEAD and pending enrollment SQLC verified; active credential and counter persistence verified; recovery code candidate | recovery, universal enforcement, activation/disable, rate limits, actual authenticator/browser, key restore |
| Operations | Loopback SMTP/MIME and disposable DB/HTTP/Chromium gates | external SMTP, durable abuse budget, trusted proxy, cleanup, backup/restore |
| Authorization | Authenticated actor / self profile only; do not infer resource membership | personal resource ownership, team/workspace roles and invitations, resource-level policy |
| Account lifecycle | No delete/re-registration policy implemented | deletion, retention, identity reuse/isolation |
| Phone / visitor | Progressive phone not mandatory at registration; guest distinct from account; earlier research not an accepted V2 implementation | verify use cases, SMS cost/provider, risk and identity rules before committing schema |

Evidence: Postman signup https://learning.postman.com/docs/getting-started/installation/account/sign-up-for-postman/ and settings https://learning.postman.com/docs/getting-started/installation/account/settings/; Google identity https://developers.google.com/identity/gsi/web/guides/verify-google-id-token; RFC 6238 https://www.rfc-editor.org/rfc/rfc6238; NIST https://pages.nist.gov/800-63-4/sp800-63b/authenticators/. No inference of Postman internal DB, key policy or provider-specific MFA. No traffic/cost measurement or production readiness claim.

Current requirement tracker: [RQ-IAM-SEC-TRACKER.md](RQ-IAM-SEC-TRACKER.md), with normalized IDs and scoped acceptance evidence; not a release checklist for production alone.

## Revised baseline scope (2026-12-01)

See [IAM baseline delivery](RQ-IAM-BASELINE-RELEASE.md) for the active implementation queue. Prioritize email signup/signin, Google association, distinct username/display name, session UX and real environment acceptance. Optional MFA lifecycle expansion deferred; preserve existing enforcement and private activation. Historical table above is not the current delivery queue. No production approval.

## IAM-B02 candidate reconciliation

Signup UI now explicitly collects mutable display name separately from immutable canonical username; profile save reads server-authoritative identity and updates selected session's display metadata. No admission/session/linking policy changes. Browser mailbox signup journey candidate pending CI. See [baseline delivery](RQ-IAM-BASELINE-RELEASE.md).

## Full SEC scope restored

All original SEC-00–07 requirements remain in scope; the baseline release queue is complementary. IAM-B02 accepted in 46658238961; resume SEC-05.5e.4/5a. Do not expose MFA lifecycle until full operational acceptance. See canonical tracker for current state.

## Final signup and remembered-session decision (code-only)

User explicitly requires three fields at email signup: username, email, password. The request rejects unknown fields; username required/canonical, display name stored as empty placeholder until authenticated onboarding writes it. Existing accounts and existing pending registration rows unchanged; new email signup does not derive a display name from username. Google profile may provide a name suggestion as before; user completes onboarding. Username remains immutable once assigned. No display name supplied in signup request. Postman reference: https://learning.postman.com/docs/getting-started/installation/account/sign-up-for-postman/; Change Email exists https://learning.postman.com/docs/getting-started/installation/account/settings/ (SCIM enterprise admin exception). BDSPro retains current password + existing factor, new-mailbox link, Google-only dual mailbox and same-ID revocation policy; no claim of identical Postman internals.

SEC-02.R04: new remembered sessions use fixed elapsed 720h idle / 2160h absolute (30/90 days), short 30m/12h unchanged. Persisted issuance timestamps identify the immutable 90-day cohort; old remembered/legacy retain 24h renewal and old absolute cap. No existing rows extended, no new column. Activity never revives expired/revoked sessions. 90-day cap is BDSPro design decision, not Postman evidence. Query and provisional generated binding updated together; run make sqlc locally. Correct QR vendor default import from pinned module. No test/build/action executed; old tests describe earlier API and durations. New code requires local verification, no production approval.

## SEC-07 implementation — code-only

Implement workspace ownership as a single owner_user_id, personal or team, editor/viewer membership, invitations bound to existing verified user ID (7-day expiry, no inheritance on re-registration). Owner may invite/revoke/change roles/remove/transfer; editor may rename; viewer read-only; owner must transfer or remove members before deleting workspace, member may leave. Workspace row lock and active session check are canonical; UI is not authorization. API and React Workspaces page support all of these operations. Actual BDS property/listing resources do not exist in V2 yet; workspaceAccess is the explicit policy boundary to reuse when those resource tables exist, not an assertion those absent APIs are protected. Do not create fake property schema to satisfy SEC-07. Account deletion requires typed current email, fresh local password + existing MFA when enabled; Google-only sets password via existing recovery first. Block any team ownership/membership (FK restrict closes concurrent responsibility insertion); personal workspace and account-specific auth data removed transactionally. Invitations bound to deleted user cascade. HMAC deletion guards (10 minutes) prevent delayed unmapped Google callback from immediately recreating account; new verified email signup allowed, new Google signup waits until guard expires. No old ID, session, credential or membership can be restored by re-registration. Deletion does not erase already retained offline backups; apply backup retention. New migrations 25/26 and SQLC sources; provisional compatible bindings included, regenerate with make sqlc locally. No tests, build, CI or migrations executed. Decisions: one owner and personal workspace per user, registered-account in-app invitation (no email dispatch or external invite), explicit transfer, hard deletion only after team responsibilities resolved, 10m Google re-admission cooldown. Team grant expiry/roles beyond owner/editor/viewer and future property access need validated business requirements; no fabricated provider acceptance. See final handoff.

## Final code-only handoff

Email signup accepts exactly username/email/password, even pre-existing pending registrations finalize with no display name. Authenticated onboarding sets display name; Google provider name may be suggested, username required if not assigned. Workspace ownership transfer and empty workspace deletion require fresh local password + MFA when enabled; other role changes require authenticated owner. No new tests or CI run. Scope caveats: no validated real property/listing APIs in this IAM repository; SEC-07 resource-specific integration is partial, and independent time-limited team grants are not implemented. Real Google/SMTP/HTTPS, restore and physical authenticator require operator setup/acceptance. SQLC bindings provisional, local generation mandatory. Prior PASS evidence belongs to old commits; no claim latest HEAD builds or runs. Retain historical test files without executing; some old assertions no longer match the new contracts. No main or production DB changes.

## SEC-07 independent team access — code-only

Migration 27 adds workspace_session_grants. Team resource reads/writes require active account session + current owner/membership role + active grant under the workspace lock. Enter is a POST, one grant per workspace/session, immutable deadline at min(account absolute, authenticated_at + 12h). 12h is an initial BDSPro design decision (not Postman internal policy); remembered personal sessions do not extend it. Revoking one's team grants creates terminal markers for all currently eligible account sessions for that workspace, including unopened ones. Removing/leaving members revokes their grants. New sign-in required after expiry/revoke; other teams/personal account sessions unchanged. No role authority stored in grant. React opens team with explicit API and displays deadline/revoke/sign-in-again. Workspace-specific properties/listings still absent, so actual business resource integration remains partial. No build/test/action performed. Migration 27 and provisional SQLC binding require local generation and acceptance.

## Final code-only implementation handoff

See [RQ-IAM-FINAL-HANDOFF.md](RQ-IAM-FINAL-HANDOFF.md) for current flow, exact time policy, migration 28/29, security evidence, password policy, data export, registration timing/cleanup fix, outstanding business/legal boundaries and local acceptance. Supersedes older schema-27 handoff descriptions. No new PASS or production/legal claim; no build/test/CI.
