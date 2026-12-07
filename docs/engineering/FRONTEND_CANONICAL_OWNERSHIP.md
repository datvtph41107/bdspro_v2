# FE-03 — Code minimality, canonical ownership and authentication UI

Baseline: FE-02 checkpoint 1de309ff5f80c2506f54fdce4c0e7cd7186bc58a.
Topic: refactor/fe-02-runtime-foundation. Historical acceptance rule superseded by the 2026-12-02 source-first decision below. No release to main or production before acceptance. Source checkpoint for this document: 68c58cecc92b731d8b6276d8021aa869d105a056.
Scope: frontend only. No changes to backend, dependencies, database, OAuth, session lifetime, cookie transport or MFA verification algorithms.

## Requirement and acceptance tracker

IMPLEMENTED means the named source change exists; ISOLATED means only the named test was executed on exact copies matching Git blobs. PARTIAL means some consumers remain. OPEN means no sufficient evidence. No integrated acceptance claim.

| ID | Requirement | State / evidence |
|---|---|---|
| UI.01 | Common authentication background, layout and card | IMPLEMENTED: 17f952a, 449c272, d8394f3, 9f114ce. Visual equivalence, responsive layout, dark mode OPEN |
| UI.02 | Continue groups by real account email; candidates remain untrusted | IMPLEMENTED: cb0cd30, 09e6031. Browser selection, remembered/expired and empty-state regression OPEN |
| UI.03 | Sign Up / Sign In / Continue visual parity with reference | IMPLEMENTED: d5533dc responsive signup split layout, shared shell/card, signin controls; browser visual acceptance OPEN |
| 01.1 | Remove Team-only logic from Personal Workspace | IMPLEMENTED: a51797a. Backend workspace.go prohibits those actions for personal kind; path rename and browser regression OPEN |
| 01.2 | Remove compatibility exports only after consumer audit | IMPLEMENTED: ba69000 exact-ref scan of 176 JS/JSX/TS source files and browser-gate.mjs/vite.config.js; removed unused aliases and config/messages.js |
| 01.3 | Remove unused symbols/terminal returns | PARTIAL: removed legacy i18n indexes, wrappers, stale setters and obsolete props; exhaustive unused-symbol analysis OPEN |
| 02.1 | Canonical MFA factor policy | IMPLEMENTED: 4ec41d1 and e8d7804 cover login, step-up, team, personal, management and enrollment input; no server policy change |
| 02.2 | One invalid-session predicate | IMPLEMENTED: 4dc264a; preserve class compatibility by delegating |
| 02.3 | Validate request policy and response contracts | PARTIAL: password policy 877e5e8 mirrors Go rune/byte limits and tests pass; workspace contract earlier; remaining contract decoders OPEN |
| 03.1 | Direct selectedRecord lookup by key | IMPLEMENTED: direct storage lookup 8ac373a; session-store isolated tests pass at 14bbb29 |
| 03.2 | Batch registry refresh | IMPLEMENTED: 5ea5e9d; cross-tab storage-event behavior OPEN |
| 03.3 | Share compatible in-flight session checks; fresh checks on invalidation | IMPLEMENTED: 3001aff, 8983cff, e8d7804; Continue now shares inspection, forces fresh read, and distinguishes unavailable from invalid. Integrated tests OPEN |
| 03.4 | Actual Network trace and request counts | OPEN; no browser trace or benchmark |
| 04.1 | Local presentation state | IMPLEMENTED for reviewed authentication/profile/account forms: 49b313b, b1f4afd, 4efef58; full runtime regression OPEN |
| 04.2 | ChangePassword and DeleteAccount own form lifecycle | IMPLEMENTED: 49b313b; form-local state, secret cleanup, identity-keyed component; integrated regression OPEN |
| 04.3 | Remove large setter-heavy action signatures | IMPLEMENTED: 49b313b, b1f4afd, 4efef58 remove React setters from account/security/auth action signatures; App owns navigation and session effects |
| 04.4 | Consistent session state/ref/storage updates | IMPLEMENTED: 3b69036, 4efef58, 14bbb29; profile canonical in useSession; session mode part of identity; isolated storage tests pass; React regression OPEN |
| 05.1 | Separate read loading and mutation busy | PARTIAL: scoped account reads, personal workspace, reset proof validation, account-settings cancellation and explicit read feedback; remaining consumer audit OPEN |
| 05.2 | Remove duplicate local locks | PARTIAL: Notifications ef5d180; perform returns skipped/completed/failed; remaining consumer audit OPEN |
| 05.3 | Cancellation and stale response protection | PARTIAL: account read/step-up identity scope includes mode, account settings and reset proof read abort, guarded email/profile actions; all async mutations/runtime OPEN |
| 06.1 | Audit routeHeadings and pageTitles | IMPLEMENTED: ba69000 removes routeHeadings, pageTitles, pages[].heading after full exact-ref named-symbol scan |
| 06.2 | Remove unused namespace compatibility | IMPLEMENTED: ba69000 removes namespace, getCopy, useCopy, config/messages.js and groups index; no production named consumers found |
| 06.3 | Reduce redundant i18n subscriptions | PARTIAL: ActiveSessions, Notifications, TeamRoutes, SessionExpiredDialog; remaining subscription audit OPEN |
| 06.4 | Canonical nested language resource | IMPLEMENTED: ba69000 retains frozen nested resource and message index; 746 EN/VI keys and placeholder parity verified |
| 07.1 | Static import/unused symbol review | PARTIAL: exact-tree relative-import checks on 44 changed JS/JSX/TS/MJS files, 2 JSON files parsed, named legacy i18n scan across 176 baseline files. No missing paths; full lint/build OPEN |
| 07.2 | Full npm test and Vite build | OPEN: full checkout blocked by DNS; 7 isolated password/storage tests passed in latest iteration, not full npm check |
| 07.3 | Browser regression and measured request counts | OPEN: browser gate corrected for actual UI and new validation/viewport assertions, not executed |
| 07.4 | Record decisions and commits | IMPLEMENTED: current checkpoint and commit evidence |

## Technical ownership

- Theme owns authentication background, AuthLayout owns shell, PageFrame owns shared card. ContinueAccount owns candidate group display, never server authentication. SignUp owns local password visibility.
- Session core owns storage metadata, transport scope and concurrent validation. Never persist credentials, treat a registry entry as authentication, or reuse a completed validation as a cache. Required new checks bypass pending reads. UI metadata update must not itself request restore.
- MFA format is one shared presentation policy in core/security/mfa-factor.js. Login and step-up have separate state; step-up hook owns its factor/code. Enrollment and protected transaction verification remain distinct.
- Read lifecycle is scoped to a page/session and cancellable; mutation lifecycle is explicit and exclusive where needed. Do not replay mutations on timeout. Notifications uses its own read loading and retains perform for writes.
- API decoders assert wire shape, never authorize. Workspace decoder follows db/query/workspace.sql and workspace.go; user roles and sensitive actions remain server-controlled.
- Nested i18n resource is canonical. Do not delete compatibility interfaces without exact-branch consumer evidence.

## Executed verification

Node 22.16.0 in an isolated directory with exact Git blobs:
- mfa-factor.js 36e2e0bd4a4f9399eef78b5bb6329b0c3a3178cb
- mfa-factor.test.js 886ccf281f68bbfc93fccfa4d504b46a9cd29b96
- contract.js 0b1e81f7f53583fe7be89d3f65fa054de2a68132
- workspace.contract.js 578fae6f3269071e8a2327331915814114decbd5
- workspace-contract.test.js 43b84c0f13dec7239d8b276083f0b211863a7f59

Command: node --test src/mfa-factor.test.js src/workspace-contract.test.js
Result: 5 pass, 0 fail. These are isolated contract/policy tests, not a Vite build, browser test or DB/provider integration test.

GitHub source reads and writes succeeded through the repository connection. Full git checkout via container failed DNS for github.com; full source scan also exceeded the tool-call limit. No full test/build, browser, backend runtime, live credentials, provider or performance verification claimed.

## Justified Code Existence — review standard

Every code element must have a demonstrated responsibility or invariant. Review the actual consumer, lifecycle and cost, not the number of lines. Do not invent work to justify an abstraction.

| Element | Existence condition |
|---|---|
| Variable | Its value is used |
| State | Data changes across the owner's lifecycle |
| Ref | Mutable value must be accessible independently of render |
| Effect | Required synchronization with an external system |
| Function | Clear action, invariant or responsibility |
| Wrapper | Adds real policy or contract |
| Export | Real consumer needs a public contract |
| File | Identifiable responsibility |
| Folder | Related components need to be organized together |
| Cache | Avoids meaningful repeated cost; clear invalidation |
| Test | Verifies a requirement or invariant, not meaningless abstraction |

Review sequence: surface -> root -> mechanism -> impact -> solution -> operation. Preserve a simpler mechanism when sufficient; avoid removing compatibility before verifying actual consumers. No new dependencies or backend change in this iteration.

## Follow-up implementation evidence

- 49b313b: local password/deletion forms, input contracts instead of React setters. App retains navigation, session invalidation and notices. Remaining email/profile/login coordination is not claimed complete.
- d5533dc: registration two-column shell on desktop, compact layout on narrow screens; shared theme/card with Continue and Sign In; sign-in forgot password alongside stay signed in. New illustration is original simple SVG; no fake integrations or copied Postman branding. Backend status and Mailpit displayed in local mode only. Pixel parity and browser evidence OPEN.
- 5e37b07: scoped account reads with abort and stale-scope protection, without using global write lock.
- 14621d4: personal workspace list/detail and MFA status read lifecycle; delete still requires password and configured factor; original server mutation semantics unchanged. Late mutation errors cannot set cooldown on a different selected account.
- e8d7804: Continue fresh shared inspection, invalid/unavailable separated; enrollment fixed TOTP uses canonical factor input; TeamRoutes one locale subscription.

GitHub compare from f598341 to e8d7804: 5 commits ahead, 0 behind, 16 changed files (all frontend). Exact Git tree was not truncated. All 12 changed JS/JSX files checked for relative import resolution, two changed JSON resources parsed. EN and VI each have 738 leaf keys, zero missing keys and zero placeholder mismatches. App checked for named removed setters/loaders; none found. These are limited source checks, not a JS parser, exhaustive lint, npm tests, browser test or performance measurement. A fresh git ls-remote in the execution environment still fails DNS for github.com; no new test execution claim for this follow-up.

## FE-03 / FE-04 follow-up checkpoint

Eight source commits from f85c3d9 to 4fff1c1; 50 changed frontend paths, zero backend/schema/dependency changes. No integration into dev.

| Commit | Evidence |
|---|---|
| ba69000 | Complete exact-ref named i18n consumer inventory and remove compatibility aliases/index |
| 877e5e8 | Shared new-password policy/field aligned to user.go UTF-8 byte and rune limits |
| ddee4c8 | Accessible field errors, busy controls, empty-account state, account group/menu names |
| f6f92af | Align existing browser gate with current registration/profile and account UI |
| b1f4afd | Email and Google forms own secrets; account/security actions return results rather than receiving setters |
| 4efef58 | Profile and auth feature-local drafts; canonical server profile in useSession; auth action inputs/results |
| 14bbb29 | Session identity mode, scoped read abort, reset-link validation independent of mutation lock |
| 4fff1c1 | Loading/error differentiation, confirmation feedback, responsive and invalid-form browser assertions |

### Current verification

- GitHub exact-tree import resolution for 44 changed JS/JSX/TS/MJS files (relative static imports only): zero missing targets. Two JSON resources parsed, 746 EN and 746 VI leaf keys, zero missing keys or placeholder mismatches. No JSX parsing, lint or full build claimed.
- Node 22.16.0: `node --test src/password.test.js src/session-store.test.js` in isolated directory, 7 tests pass, 0 fail. Git blob SHA verified for password.js 7eeeef94d3b78d4c2fe455e5afd2bfbad27028a0, password.test.js a9b93d2b1a44d82ae33c85f84b3f7213a1e4ffa5, session-store.js 01596797d7d2abc1c48b1b630ae50f05c365cd64, session-store.test.js 4cf0849974e63a87b6dd4b6316e62fd7f30512c8.
- Earlier isolated MFA/Workspace tests remain historical, not rerun against integrated checkout.
- `git ls-remote` fails: Could not resolve host: github.com. Existing auth gate and browser gate cannot be executed here without full checkout and dependencies. No external Google OAuth or real mailbox testing.
- Browser gate selectors updated to named account groups/menu and real onboarding/profile contract; new assertions for 390/1280 viewport overflow and invalid password not sending register request. These assertions are **not yet executed**.

### FE-04 — Implementation and acceptance scope

Source implemented means that a mechanism exists in the branch; it does not mean UI/UX acceptance. Scope is the actual BDSPro account/workspace features, not unimplemented Postman integrations.

| Group | Implemented mechanisms | Outstanding acceptance / development |
|---|---|---|
| 04.01 Design system | Shared theme, layout, PageFrame, controls, form busy indication and password field | All-screen visual calibration, light/dark contrast, dialogs/menu keyboard behavior, review unsupported controls |
| 04.02 Authentication | Continue, SignIn, SignUp, registration verification, reset, OAuth, onboarding, MFA and expired dialog source; feature ownership and inline feedback | Real browser/provider flows, resend/expiry, mobile/desktop screenshot comparison, accessibility and request traces |
| 04.03 Workspace | Workspace shell, profile, account, notification, personal/team and session/security views exist; canonical profile and scoped reads | Verify every interaction and role, responsive layout, remaining dead-code/consumer and mutation audit |
| 04.04 Validation & interaction | New password rule, email/username field errors, confirmation mismatch, loading/busy distinction, error descriptions, invalid form guard and scope checks | Remaining field/response contracts, retry and network states, full keyboard/focus, concurrent mutation review |
| 04.05 Acceptance | Isolated policy/storage tests and named source/import/resource checks | Full npm check, browser gate, full auth gate, visual acceptance, Network trace, provider end-to-end verification |

### Integration rule

Do not advance dev while any FE-03 or FE-04 required acceptance gate remains open. No force push, no bypass of backend authorization, no claim that every technical debt item is closed. The next work must prioritize integrated execution and repair any observed regressions, then close remaining consumer/contract/accessibility items based on evidence. Use the existing disposable auth gate rather than adding new runtime dependencies.

## Follow-up: contract and security interaction review

Three source commits from e4c91e9 to d5d273c, 25 frontend paths changed. No new dependency, backend, schema or production policy changes.

| Commit | Mechanism / acceptance evidence |
|---|---|
| 3824900 | Fix malformed legacy-alias test regex; validate session list items, history events, export identity, email-change results, reauthentication and password mutation statuses against session.go, account_security.go, email_change.go, password_reset_link.go, password_recovery.go, sign_in_methods.go and db/query/security_events.sql. |
| 50e8df0 | AccountData history is a cancellable read, not a global mutation; export errors are shown inside its dialog and download identity is checked. AccountSettings independently retries membership and security reads. Team transfer/leave uses explicit unavailable/retry status rather than a fabricated password state, with session scope guards. |
| d5d273c | Step-up reads expose retry and confirm invalid session through the shared session mechanism; session-expired alertdialog is native modal, Escape cannot silently dismiss it; late OAuth start and logout do not affect a different selected account; MFA disable revalidates other candidates instead of removing newly issued sessions without checking. |

### Verification at this checkpoint

- Node 22.16.0: 15 isolated tests passed, 0 failed, using 12 source/test blobs whose Git SHA values match this checkpoint. Suites: account-contract, registration-contract, workspace-contract, password, session-store. Includes regression checks for malformed records, duplicate session IDs, mutation result status, password byte/rune boundaries and session identity.
- Relative import paths of 22 changed JS/JSX files resolve against exact non-truncated Git tree; both JSON resources parse; 747 EN and 747 VI keys, zero missing keys or interpolation mismatches.
- These checks do not constitute an exhaustive JSX parse, lint, full npm test, build, browser integration, focus/accessibility or network-trace result. Git checkout is blocked in execution environment by DNS (github.com); Docker unavailable. The existing local acceptance gate remains mandatory.

### Outstanding requirements

FE-03.02.3 is still partial (remaining endpoint contracts, including login/issuance and workspace mutation responses, require separate review and regression). FE-03.05.1 and 05.3 have additional implementation evidence above but are not fully accepted. FE-04.04 has retry, modal and error-feedback improvements; keyboard, visual and cross-session runtime evidence is still open. Do not merge into dev until the full integrated gates and remaining review items pass. No declaration of 100% completion based on source inspection alone.

## Follow-up: issuance, session and registration contract review

Four source commits from 8e2c342 to 4ac04c0, 20 changed frontend files. No new runtime dependency, backend, schema or production security policy changes.

| Commit | Evidence |
|---|---|
| 589a92f | Cookie issuance validates session/user fields and forbids bearer/proof fields; primary MFA challenge remains bound by existing mfaLoginChallenge. Google start validates the authorization endpoint. Workspace access, mutation and invitation results require their respective server status. |
| 5b7d8c7 | Cookie acceptance uses canonical fresh inspect, shares concurrent confirmation, distinguishes unavailable from confirmed invalid session. OAuth callback rejects malformed timestamp, missing browser binding and duplicate state/code parameters. |
| 7e60176 | Registration delivery/status/completion response rules match user.go and registration_verification.go; resend window and code expiry are distinct in the UI, delivery failure is not presented as successful delivery. |
| 4ac04c0 | Whitelist persisted registration proof, reject malformed metadata, retain explicit completion receipt lookup and test storage boundaries. |

### Verification

- Node 22.16.0: 31 isolated tests passed, 0 failed, on reconstructed exact source/test blobs in /tmp/bds-fe03-contract. Suites: account-contract, issuance-contract, workspace-contract, registration-contract, registration-proof, auth-links, session-inspection, session-store, password. Newly changed contract, session, OAuth and registration proof/test blob hashes were compared against the exact GitHub checkpoint; this is not a full frontend checkout.
- Static relative import targets resolved for all 18 changed JS/JSX files against the complete Git tree. Both language JSON files parsed; EN/VI each have 748 keys, no missing keys or placeholder mismatch. Not a complete parser/linter/build run.
- Retried git ls-remote; DNS still cannot resolve github.com in the execution environment. Docker is not available. No full npm test, Vite build, browser/network trace or external OAuth/SMTP acceptance is claimed.

### Remaining gate

FE-03.02.3 has additional evidence for issuance, registration and workspace mutations; do not close the entire contract review before checking remaining MFA management, notification and session mutation responses and their consumers. FE-03.03.3 has isolated deduplication assertions, but 03.4 still requires real browser request counts. FE-04 registration states have source-level implementation, not visual acceptance. Full unused-symbol and lifecycle review and integrated gates remain open. Dev remains unchanged; do not merge until acceptance.

## Follow-up: MFA, notification and session mutation boundaries

Three source/test commits from c397565 to 68c58ce; 16 changed frontend paths. No backend/schema/runtime dependency changes.

| Commit | Mechanism |
|---|---|
| b6fb69d | MFA service uses the existing enrollment and recovery parsers exactly once; mutation services validate logout, activity, revoke and MFA cancellation/disable acknowledgements. Notification update validates the requested topic/channel value against the returned snapshot. |
| b80996c | Focused tests cover zero-count revocation, malformed acknowledgements, wrong/duplicate preferences and credential exclusion on sign-in-required responses. |
| 68c58ce | Notification read failure, saved and empty feedback; uncertain write triggers read reconciliation, never an automatic repeated write. Remove duplicated i18n subscriptions in integration cards and duplicate Active Sessions refresh action. |

### Actual verification

- Node 22.16.0: 36 isolated tests passed, zero failed. All 26 source/test files in the isolated suite were compared by Git blob SHA against this exact tree. This is not the complete frontend npm test suite; api.test.js additions and architecture/content tests have not been executed at this checkpoint.
- TypeScript parser already available in the execution environment (no dependency added): MFAEnrollment.jsx and Notifications.jsx both had zero syntax diagnostics; the two input blobs were verified against GitHub. This is syntax checking, not type checking, bundling or browser execution.
- All 13 changed JS/JSX relative static import paths resolve against the full, non-truncated Git tree; both changed JSON resources parse. EN/VI each contain 750 keys, with no missing keys or placeholder mismatch.
- Reattempted git ls-remote: DNS cannot resolve github.com. Docker unavailable. GitHub connector supports source reads/writes, not an integrated shell/build. No GitHub Actions workflow exists at this checkpoint; the actions permissions endpoint was not accessible through the connector. No new CI configuration was introduced.

### Acceptance status

The previously listed MFA, session and notification mutation contract gaps have source implementation and focused decoder tests. Do not mark the entire contract/technical policy requirement or UI/UX as accepted: integrated transport tests, remaining source/consumer audit, complete static checks, production build, browser and network evidence are still required. Notification delivery and external integrations remain explicitly unavailable. Dev must stay unchanged until the mandatory acceptance gates pass.

## Local gate

```bash
git fetch origin
git switch refactor/fe-02-runtime-foundation
git pull --ff-only origin refactor/fe-02-runtime-foundation
cd frontend
npm install
npm run check
npm run dev
```

Existing integrated test gate (from repository root; committed HEAD, disposable fixtures, no working .env):

```bash
bash scripts/auth-gate.sh --frontend-unit
bash scripts/auth-gate.sh --browser
# Full regression including database, backend, and browser:
bash scripts/auth-gate.sh full
```

Browser checks: Continue (valid/expired/signed-out candidate, empty registry, network failure, cross-tab revoke), register/login/reset/Google/MFA, protected step-up flows, profile edit without redundant restore, Notification read while unrelated mutation is busy, Team/Personal operations and malformed response rejection. Preserve backend authority and inspect Network initiator/request ID, not cookies, proof or credential payloads. No force push or merge performed.

## 2026-12-02 — Source-first integration decision (owner requested)

The owner explicitly changed the sequencing: finish the implementation on the topic branch and merge source into dev; defer test writing, test execution, CI and integrated acceptance until the next phase. This decision supersedes the earlier pre-dev acceptance rule throughout this historical document. It does not certify the source or authorize a production release. Existing tests and the existing disposable local gate are preserved. The newly introduced frontend-acceptance workflow is removed from the candidate tree; no new test or workflow is added in this phase.

Source evidence:
- 865bd6c: canonical session key and direct ID lookup, step-up revision scope, recovery acknowledgement decoder, separate reset-link loading/invalid/unavailable states, retry and form validation.
- 8e4c84e: direct Team settings detail reads, route-local state, separate list loading/mutation state, confirmation dialog for session/team/member revocation, single locale subscription for date consumers, public-profile retry and busy form affordances.
- Final source handoff: PersonalWorkspace module naming matches its responsibility; readiness probe belongs to local AuthLayout; page focus follows navigation; stale route labels are scoped; duplicate team refresh removed.

Prior source work and SQLC synchronization are retained. No API authorization, session lifetime, cookie transport, MFA algorithm, schema migration or runtime dependency changes in this phase. No fake implementation of API keys, Slack/Teams delivery, favicon uploads or unavailable backend features. FE-03.03.4 / FE-03.07 and FE-04.05 runtime acceptance, visual equivalence, measured request counts, full unused-symbol analysis and provider integration remain deferred/unverified. Source implementation is not a claim of zero technical debt. Dev integration is the requested development checkpoint, not acceptance.


## 2026-12-03 — FE-04 source integration

See [Product experience and canonical architecture checkpoint](FRONTEND_PRODUCT_EXPERIENCE.md) for the current dev source inventory, dependency graph evidence, delivered ProductShowcase and deferred runtime acceptance. Earlier checkpoint and gate descriptions above remain historical.


## REQ-06 route component ownership

See [Component routing and performance contract](FRONTEND_COMPONENT_ROUTING.md) for the current route grouping, alias and view/layout ownership. Earlier shell/screen-specific implementation descriptions are historical.

## 2026-12-07 — Value-driven ownership sweep (identity/navigation/session)

Scope: frontend runtime; no API/schema/dependency changes. Source-first checkpoint, runtime acceptance pending. The existing Go ingress already issues X-Request-ID and logs matched route/status/duration; HTTP ApiError already retains that request ID. Do not create a parallel correlation system without a real consumer.

| Requirement | Owner and concrete change | Acceptance |
|---|---|---|
| OT-01 Remove speculative identifier | Delete authInteraction module and its obsolete unit test; canonical path derives from admitted route; remove legacy storage key | No authFlowId on URLs; legacy query stripped without restart; OAuth state/proofs unaffected |
| OT-02 Identity comparison | sessionStorage owns sameRecord (immutable identity), sameCandidate (identity + email), sameSessionMetadata (adds display name), candidateKey (evidence key); runtime and Redux reuse them | Email change invalidates evidence, display name update does not |
| OT-03 Derived account presentation | session selector derives verifiedAccounts, canReturnToAccounts, chooserEmpty; View renders rows; controller adds busy/expiry guard | One newest verified session per account, Back only on Login, no redirect while pending/unavailable |
| OT-04 No-op persistence | storage owner skips unchanged record/selection/last-route writes | Repeated identical write count stays constant; changed metadata persists |
| OT-05 Preserve existing security | Backend is authority; discovery evidence scoped to check, selection requires fresh profile, no new credential transport | Regression gate for logout/revoke, tab isolation, expired/missing cookie, network errors |

Next audit targets, not completed: endpoint read lifetime and cancellation, RTK Query cache keys and invalidation, redundant subscriptions, component/form primitives, backend query counts and transaction boundaries. Use existing route/request trace and build report; measure before adding a library or generic abstraction. Browser and unit tests updated but not executed. No claim of measured latency reduction.

## OT-06 through OT-11 — subscription and read lifecycle checkpoint (2026-12-07)

Baseline: c83c848. Scope: frontend session/navigation runtime and existing RTK Query. No dependency, endpoint, migration or production configuration changes.

| Requirement | Evidence and decision | Acceptance |
|---|---|---|
| OT-06 Subscription | Session controller subscribes to startup readiness boolean, not candidate arrays or general busy state. useSessionSelection is the selection-only contract; full profile remains opt-in through useSession. Workspace reads only the user and uses shallow equality. Unchanged selection reference is retained on profile update. | Profile-only edits and candidate refreshes do not cause selection-only subscriptions to change. React Profiler needed to quantify commits. |
| OT-07 Context | Keep existing scoped command captures; do not memoize old callbacks across visits, or copy Redux state to Context. | No stale command admitted after session/route revision changes. Broader provider consumer audit remains open. |
| OT-08 Mount | Preserve existing keyed PageVisitBoundary and workspace shell; no new render keys or blanket React.memo. | Same-target navigation retains DOM; full render/remount profiling remains open. |
| OT-09 HTTP lifecycle | Discovery accepts existing RequestOptions.signal through API/service/bootstrap/runtime. No new transport. | Native fetch receives the originating abort signal, combined with timeout by request.ts. |
| OT-10 Cancellation | On route-effect cleanup abort discovery, reject late response even if transport ignores abort. On session/restore revision change abort running RTK Query reads before resetApiState. Do not abort/replay writes or shared independent status reads indiscriminately. | Unit covers late discovery result; browser scenario must delay discovery, change route, inspect canceled request. Verify running RTK reads abort on selection change and cache is isolated. |
| OT-11 Cache | Keep RTK Query retention and freshness contracts; keep fresh proof/security reads distinct from display cache. Reset on selection/restore, preserve same-session route cache. | Compare network counts across same-session visits; cross-session late results must not populate replacement UI. Endpoint-by-endpoint invalidation audit remains open. |

References: https://react-redux.js.org/api/hooks ; https://redux-toolkit.js.org/rtk-query/api/created-api/api-slice-utils ; https://redux-toolkit.js.org/rtk-query/usage/cache-behavior . Verify behavior with the pinned package version, not assumptions from latest docs. Abort is client cancellation, not server transaction rollback. No performance percentage claimed. Unit cases added; build, lint, runtime and regression gates not run in this checkpoint. Next: endpoint cache/invalidation consumer inventory, form/validation ownership, error/loading boundaries, event/timer lifecycle; backend separately.

## OT-11 through OT-15 — refresh continuity and controlled form contract (2026-12-07)

Baseline f51bd73. Scope: targeted frontend source changes, not full acceptance.

| Requirement | Source change and measurable acceptance |
|---|---|
| OT-11 | useQueryRead accepts explicit retainWhileFetching for read-only display continuity. Uses currentData (same query args), never previous-argument data. isReady still requires settled live request and current scope; errors hide the snapshot. Notifications and Active Sessions opt in; security/proof consumers keep strict default. Browser: one GET per refresh, same table DOM, disabled actions during refresh. |
| OT-12 | Controlled form validate(formElement) focuses first editable invalid named control in DOM order; nine submit consumers pass native event.currentTarget. No new form state or validation library. Team forms using React Hook Form + Zod are left intact. Browser: invalid submit focuses field, no HTTP request, field aria-invalid. |
| OT-13 | SignIn and SignUp reuse existing FormActions for submit label/loading instead of repeating Button busy-label expression. Native InputField keeps existing label/error associations. |
| OT-14 | Keep existing server field error scoping, requestErrorMessage and PageFeedback. No new generic error pipeline. Remaining audit: mapping and localization coverage, server request ID presentation. |
| OT-15 | Initial fetch retains skeleton; same-argument refresh retains confirmed display and shows inline indicator. Refresh/write/revoke controls disabled while fetching; confirmation closes if snapshot changes. No optimistic mutation or automatic replay. |

No changes to retention seconds, cache keys, API, DB, or dependencies. Refetch retention applies only to display, not authorization or fresh security evidence. Scope changes still reset/abort via existing Redux runtime. Regression cases written in browser-gate.mjs; not run. Existing gate may contain legacy fixture expectations; verify on the current source before acceptance. Next audit: actual endpoint invalidation callers, remaining form consumers, events/timers and memory ownership. See https://redux-toolkit.js.org/rtk-query/usage/queries for currentData/isFetching distinction; confirm against pinned version when running tests.

## OT-16–OT-18 — resource lifecycle checkpoint (baseline 074588c)

| Requirement | Evidence and owner | Status |
|---|---|---|
| OT-16 | sessionRuntime.monitor owns polling and cross-tab subscriptions; add monitor-lifetime AbortSignal for discovery. useLocalClock owns finite countdown and stops on deadline without waiting for React cleanup. | Source implemented; unit monitor case added, browser timer verification pending |
| OT-17 | useScopedRead releases obsolete snapshot on attempt/scope disable while retaining existing command fences and request abort; team/preferences storage skips identical writes. | Source implemented; heap/CPU evidence pending |
| OT-18 | reviewed ProductShowcase controller and existing native cleanup, no second animation clock or new dependency. Preferences singleton listeners intentionally live for document lifetime. | Targeted review, whole-source dependency audit remains open |

PL-10/12/16 linked; PL-15 visual stability still requires actual layout-shift measurement. No build/lint/test/benchmark run. See FRONTEND_LOADING_PRELOAD.md for remaining validation. WS-02 onward remains independent. No claimed full frontend or backend completion.
