# RQ-IAM — Master SEC implementation tracker

2026-12-01. Verified baseline 0aa3b1d16626a3f54fd1c2ce59c523d13058a2e6, run [46642254831](https://github.com/datvtph41107/bdspro_v2/actions/runs/46642254831), job 142624155408: success. This is an explicit normalized 34-item checklist reconstructed from the prior phase-level 18/34 baseline, master flow and historical policy evidence; R identifiers are newly assigned, not a verbatim historical ID mapping. PASS means scoped automated acceptance, not production approval. CODE means implemented candidate but not accepted, counted as pending. The source of business scope is [master flow](RQ-IAM-MASTER-FLOW.md); detailed evidence is [security policy](RQ-IAM-SECURITY-POLICY.md) and [MFA](RQ-IAM-SEC05.md). Main canonical workflow reconciliation remains pending.

**Historical scoped CI acceptance before code-only changes (not current HEAD):**

| Phase | PASS / total |
|---|---|
| SEC-00 | 1/1 |
| SEC-01 | 3/3 |
| SEC-02 | 3/5 |
| SEC-03 | 4/5 |
| SEC-04 | 6/6 |
| SEC-05 | 0/5 |
| SEC-06 | 1/5 |
| SEC-07 | 0/4 |
| Total | 18/34 |

| Requirement | State | Scope | Acceptance / evidence |
|---|---|---|---|
| SEC-00.R01 | CODE | Verified disposable baseline | Migration baseline verified historically through 23; migrations 24–29 and SQLC bindings are unverified; regenerate locally. |
| SEC-01.R01 | CODE | Server session policy | New remembered 30d idle/90d absolute; older remembered 24h/7d unchanged; short unchanged; explicit persisted idle policy and second-factor evidence. |
| SEC-01.R02 | CODE | Session activity and revocation | Activity/revocation implemented; policy renewal updated, local acceptance pending. |
| SEC-01.R03 | PASS | Retained session migration | Migration 15 downgrade/upgrade cannot extend/revive credentials; gate 46609667618. |
| SEC-02.R01 | PASS | Cookie/CSRF transport | HttpOnly, Secure HTTPS, SameSite Strict, explicit session selector, origin/mixed transport checks. |
| SEC-02.R02 | PASS | React account registry | Metadata only; Continue, Switch, reload, independent tabs and stale cleanup. |
| SEC-02.R03 | PASS | Browser session regression | Real loopback Chromium: logout, expiry, network failure, cross-origin rejection; 46642254831. |
| SEC-02.R04 | CODE | Remembered duration | New 30d idle/90d absolute implemented, existing sessions not extended. |
| SEC-02.R05 | CODE | Production ingress | Same-host HTTPS proxy, cookie-only deployed mode, local bearer; actual deployment pending. |
| SEC-03.R01 | CODE | Verified admission | Three-field email registration; verify-first, OTP/link/browser binding and explicit sign-in; display name in onboarding. |
| SEC-03.R02 | PASS | Username and canonical identity | Distinct username/display name, unique canonical claims, password aliases; stable user ID. |
| SEC-03.R03 | PASS | Google identity association | Provider subject, narrow eligible Gmail first association, no arbitrary merge; synthetic provider gate. |
| SEC-03.R04 | PASS | Sign-in method lifecycle | Explicit connect/unlink, Google-first password setup, cross-method same ID; synthetic provider gate. |
| SEC-03.R05 | BLOCKED | Live Google provider acceptance | Real Google OAuth requires user-controlled client configuration and live acceptance; runtime already implemented. |
| SEC-04.R01 | PASS | Password recovery | 30m single-use reset link, no automatic session, revoke old sessions. |
| SEC-04.R02 | PASS | Password change | Fresh password proof, purpose/session bound, revoke sessions and stale proofs. |
| SEC-04.R03 | PASS | Password-account email change | Fresh password/new mailbox verification, old alert, same user ID. |
| SEC-04.R04 | PASS | Google-only email change | Current and new mailbox proof plus session; not forced Google reauth or MFA. |
| SEC-04.R05 | PASS | Email-change browser acceptance | Loopback SMTP and actual React verification, mailbox alerts and identity preservation; 46628584834. |
| SEC-04.R06 | PASS | Retire old recovery OTP | Migration 19 retained-data checks, removed obsolete table/operations, no capability resurrection; 46629880617. |
| SEC-05.R01 | CODE | Enrollment and activation | Opt-in enrollment, QR/manual, expiry, atomic activation, recovery issue. |
| SEC-05.R02 | CODE | MFA verification and replay | Shared factor budget/replay, TOTP and recovery sign-in frontend; local authenticator acceptance pending. |
| SEC-05.R03 | CODE | Recovery code lifecycle | Recovery hashes, single-use, replacement, one-time display/download, UI. |
| SEC-05.R04 | CODE | Universal enforcement | Password/Google gate before session, sensitive frontend step-up, no early association. |
| SEC-05.R05 | CODE | Disable/recovery/acceptance | Disable, keyring, startup validation, offline rotation; no mailbox-only bypass; real key restore pending. |
| SEC-06.R01 | PASS | Loopback SMTP submission | Real SMTP and MIME/old-new alerts on synthetic mailboxes; not external delivery. |
| SEC-06.R02 | CODE | External SMTP | Implicit TLS and mandatory STARTTLS provider client; real provider configuration and delivery pending. |
| SEC-06.R03 | CODE | Abuse limits | Durable IP/target budgets, cooldowns and shared MFA budget; local acceptance pending. |
| SEC-06.R04 | CODE | Cleanup/retention | Bounded cleanup, backup/restore instructions; actual restore and retention acceptance pending. |
| SEC-06.R05 | CODE | Trusted proxy and observability | Trusted same-host proxy, request logs and deployment templates; actual ingress/monitoring pending. |
| SEC-07.R01 | CODE | Team/workspace membership | Personal/team workspace; registered-user invite, accept/decline, leave, role and owner transfer. Independent 12h team/session grants and team-specific revocation implemented; local acceptance pending. |
| SEC-07.R02 | PARTIAL | Authorization and ownership | Workspace resource access and ownership implemented; actual property/listing resource APIs not present, must integrate policy when built. |
| SEC-07.R03 | CODE | Account deletion | Fresh password/MFA, confirmation, team blockers, atomic account cleanup, personal workspace removal, sessions retired. |
| SEC-07.R04 | CODE | Re-registration isolation | New identity on re-registration, user-ID-bound invitations, old credentials removed, 10m Google re-admission guard. |

## Historical SEC-05 implementation increments (superseded by code-only checkpoints below)
- 05.0 source boundary audit PASS; 05.1a primitives PASS; 05.1b pending enrollment/key parsing PASS (46640667213); 05.2 active credential/counter/downgrade PASS (46642254831).
- 05.3a/b/c recovery generation/hash, migration 22, consume/replace test candidate CODE; next exact generated SQLC sync and full migration/DB/browser regression.
- 05.4 login intermediate proof and durable shared MFA failure budget; defer provider mapping mutation until factors pass.
- 05.5 enrollment/activation/disable, recovery issuance/regeneration, notifications and sensitive change policy, complete key lifecycle.
- 05.6 actual authenticator and browser end-to-end; rollback compatibility/restore and no bypass. Only after acceptance expose activation.
- Then SEC-02/03/06 remaining live/operational acceptance; SEC-07 after validating resource/membership and deletion requirements. No production release on aggregate PASS percentage alone.

## Scope not counted in the 34
Phone OTP, anonymous visitor/progressive identity, SMS provider and cost, business resource authorization details need separate validated requirements. No implied implementation. Postman behavior comparator, no claim of its internal TTL/schema/key policy. No real secrets committed; no production database changes or main promotion.

## SEC-05.3d checkpoint

Run 46643219649 at dece8e82d302fe432dec0e75b6ebbc892e39570a stopped at generated parity; artifact 15484664968 verified. Generated recovery bindings synchronized with exact candidate bytes (15 blob checks required before ref update). SEC-05.R03 remains CODE; no top-level PASS change. Next: migration 22 full acceptance then SEC-05.4 login proof and shared MFA attempt budget.

## SEC-05.4a/b candidate

CI run 46643732540 at b1486705e4691f97561577265909aa702bbe9141 reports success. Migration 22/recovery acceptance is green; exact job log details require reconciliation in the next checkpoint. Migration 23 proof/budget schema, SQLC query and integration test candidate CODE; SEC-05.R02/R04 remain incomplete, R03 remains CODE until full recovery lifecycle. Next exact generated synchronization and acceptance, then actual password/Google enforcement. No top-level PASS change.

## SEC-05.4b.1 checkpoint

Migration 22 persistence verified by run 46643732540; SEC-05.R03 remains CODE (runtime issuance/regeneration and recovery login still pending). Migration 23 strict parity failed before build in run 46644485089. Exact generated synchronization of verified artifact 15484849373; full CI pending. Next actual primary authentication enforcement and MFA completion; no top-level PASS change.

## SEC-05.4 runtime candidate

Migration 23 verified by run 46646166298. SEC-05.R02/R04 CODE: primary challenge, completion, committed budget, atomic factor/proof/session and deferred Google mapping; runtime tests authored, CI pending. R03 remains CODE; activation/regeneration UI and sensitive step-up pending. No top-level PASS change.

## SEC-05.4 verified / SEC-05.5a candidate

Run 46647115794 verified backend runtime enforcement with synthetic Google, not live provider or MFA UI. SEC-05.R02/R04 remain CODE pending full end-to-end acceptance. Fresh MFA reauth and explicit link callback guard CODE; shared consumer, purpose proof, durable budget. No top-level PASS change. Verify candidate CI before activation.

## SEC-05.5a.1 build blocker

Run 46647989646 failed at unused time import in mfa_login.go, SQLC parity passed. Correct stale import only; SEC-05.5a still CODE, runtime acceptance pending. Enrollment withheld. No new top-level PASS.

## SEC-05.5b candidate

SEC-05.R01 CODE: private enrollment start/confirm/cancel and atomic activation. SQLC generated output and candidate gate pending, no public routes. Overall 18/34 PASS.

## SEC-05.5b.1 checkpoint

Fresh MFA step-up PASS in scoped backend gate 46648600020; SEC-05.R01 remains CODE. Enrollment candidate 46649168747 failed generated parity before runtime, artifact 15488932721 verified. Exact generated synchronization, full gate pending. No top-level PASS change or public enrollment. Next acceptance then recovery regeneration/disable.

## SEC-05.5b.3 candidate

Activation concurrency and rollback tests authored; SEC-05.R01 remains CODE. Full gate before regeneration and disable. No top-level PASS change.

## SEC-05.5c checkpoint

Activation rollback/concurrency PASS in run 46650176593 (private lab). Recovery regeneration runtime CODE; candidate tests and gate pending. SEC-05.R01/R03 remain CODE until lifecycle and UI acceptance. Next disable after green regeneration gate. Overall 18/34 PASS.

## SEC-05.5d candidate

SEC-05.R05 CODE: private disable/retirement and rollback acceptance candidate. No new migration; one generated operation pending synchronization. Overall 18/34 PASS. Next exact parity, full gate, then frontend lifecycle and key restore.

## SEC-05.5d.1 checkpoint

Regeneration backend accepted by run 46650885068; SEC-05.R03 remains CODE pending lifecycle/UI acceptance. Disable candidate run 46651507820 stopped at generated parity before build. Verified artifact 15489919028; exact generated retirement binding synchronization; SEC-05.R05 remains CODE pending full gate. No top-level PASS change. Next disable acceptance then frontend login and settings.

## SEC-05.5e.1 checkpoint

Disable private backend gate PASS in run 46652017589. Frontend MFA login CODE: password and Google callback challenge handling, memory-only proof, completion and browser test. SEC-05.R02/R04 remain CODE pending full UI/browser and provider acceptance. Next full gate and Account Settings/step-up. 18/34 PASS unchanged.

## SEC-05.5e.2 checkpoint

Frontend MFA recovery sign-in PASS in run 46652994994 (Chromium 5.11s). MFA status endpoint and settings UI CODE; tests authored, candidate gate pending. Top-level MFA requirements remain CODE pending complete lifecycle UI and operational acceptance; 18/34 PASS.

## SEC-05.5e.3 checkpoint

SEC-05.5e.2 status PASS in run 46653714837. Manual setup, confirm/cancel, recovery display and disposable browser lab capability CODE, CI pending. QR and remaining lifecycle client/operational acceptance pending. Overall 18/34 PASS.

## Baseline delivery scope reset (2026-12-01)

User approved prioritizing core account journeys over optional MFA expansion. Last MFA enrollment browser gate 46654960436 passed at 7782c60; preserve code, schema and enforcement, do not expose activation or continue UI/key work now. All five SEC-05 top-level requirements DEFERRED for baseline delivery, not PASS or removed; historical acceptance 18/34 remains. Active queue: [IAM baseline delivery](RQ-IAM-BASELINE-RELEASE.md) IAM-B01 environment contract CODE. Remaining SEC-02/03/06 operational and SEC-07 ownership/lifecycle need acceptance or explicit scope decision. No production approval or main promotion.

## IAM-B02 revised delivery checkpoint

IAM-B01 configuration gate PASS at 47fa61f, run 46656553553. Core signup/display name and Continue metadata candidate CODE; full CI pending. MFA expansion remains deferred, historical SEC acceptance count 18/34 unchanged. Active release queue: RQ-IAM-BASELINE-RELEASE.md.

## Master scope restored — SEC-05.5e.4 / 05.5e.5a candidate

User explicitly requested finishing all prior SEC milestones rather than replacing them with the baseline queue. The original 34-item tracker remains authoritative for full scope; IAM-B01–B06 is a complementary delivery/environment view. No SEC item removed or waived. Historical 18/34 PASS unchanged until complete scoped acceptance. Verified parent 12b179cc23a130623dd7adb0e33805eaaae007b0, [run 46658238961](https://github.com/datvtph41107/bdspro_v2/actions/runs/46658238961), job 142680423867 SUCCESS: email signup via actual loopback mailbox, explicit sign-in, display name/username same-ID and Continue, duplicate rejection, manual TOTP enrollment, HTTP 2.47s, Chromium 8.84s. IAM-B02 scoped PASS. Live Google/SMTP/ingress still require external inputs.

Resume MFA lifecycle at recovery and disable UI. Shared RecoveryCodes component is now used by both enrollment and regeneration, explicit user-triggered local plaintext download via transient Blob, no server retrieval or storage. Authenticated management form requires current password, TOTP or unused recovery code, explicit consequence acknowledgement; clear input after request; ambiguous response requires status review. Backend already enforces shared budget and atomic mutation; no change to crypto/transaction. Regeneration keeps current session and publishes invalidation hint. Confirmed disable clears only affected user's local session metadata, signs in again, preserves other accounts; server owns revocation. Existing status helper advertises managementAvailable only in lab mux for active password-capable account with configured key; application router remains read-only. No public lifecycle exposure, schema, dependency or production mutation. Browser test adds file-content download, wrong password, replacement, old code rejection, disable and same-ID login. CI pending. Remaining QR, sensitive step-up UI, TOTP-specific positive/replay and concurrent regeneration/cross-session activation, key lifecycle/restore, lost-factor recovery policy, actual authenticator and Google browser acceptance/release. No main change. Continue one bounded increment with exact CI before next ref update.

## Code completion mode (user directive)

Stop automated CI/tests; retain previous evidence and test source, remove dev workflow trigger. No new test, build, execution or CI result is claimed. SEC-05 code now includes local QR, sensitive MFA step-up and keyring/startup validation/offline rotation; opt-in enrollment and active credential management registered. Physical authenticator, provider, backup restore and runtime acceptance remain local/deployment responsibilities. Historical 18/34 PASS remains an evidence count, not the code completion count. Continue SEC-02/06/07 implementation without CI gates.

## Code completion — SEC-02/06 operational implementation

Retain current remembered policy (24h idle/7d absolute), no arbitrary 30-day extension. Deployed cookie-only ingress with explicit same-host proxy, Caddy/static SPA and service templates, remote DB verify-full, authenticated implicit TLS or mandatory STARTTLS SMTP; migration 24 durable HMAC-keyed per-IP and per-target rate limits, bounded cleanup and request logs. Prior per-credential MFA budget retained. SQLC new binding provisional; run make sqlc locally. Backup/restore/provider setup remains operator work and has not been executed. No new tests/CI. SEC-02.R04 policy decided; SEC-02.R05/06.R02–05 code delivered, operational acceptance not claimed. See deploy/README.md.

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
