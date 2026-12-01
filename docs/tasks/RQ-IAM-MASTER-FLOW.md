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
