# FE-03 — Code minimality, canonical ownership and authentication UI

Baseline: FE-02 checkpoint 1de309ff5f80c2506f54fdce4c0e7cd7186bc58a.
Topic: refactor/fe-02-runtime-foundation. Do not merge to dev/main until the acceptance gates pass. Source checkpoint for this document: 2316fe61838c93ff0c3e07e3eb5dfe78525229d3.
Scope: frontend only. No changes to backend, dependencies, database, OAuth, session lifetime, cookie transport or MFA verification algorithms.

## Requirement and acceptance tracker

IMPLEMENTED means the named source change exists; ISOLATED means only the named test was executed on exact copies matching Git blobs. PARTIAL means some consumers remain. OPEN means no sufficient evidence. No integrated acceptance claim.

| ID | Requirement | State / evidence |
|---|---|---|
| UI.01 | Common authentication background, layout and card | IMPLEMENTED: 17f952a, 449c272, d8394f3, 9f114ce. Visual equivalence, responsive layout, dark mode OPEN |
| UI.02 | Continue groups by real account email; candidates remain untrusted | IMPLEMENTED: cb0cd30, 09e6031. Browser selection, remembered/expired and empty-state regression OPEN |
| UI.03 | Sign Up / Sign In / Continue visual parity with reference | PARTIAL: shared shell/card; split signup layout, final visual calibration and browser evidence OPEN |
| 01.1 | Remove Team-only logic from Personal Workspace | IMPLEMENTED: a51797a. Backend workspace.go prohibits those actions for personal kind; path rename and browser regression OPEN |
| 01.2 | Remove compatibility exports only after consumer audit | OPEN: complete exact-branch consumer inventory not available |
| 01.3 | Remove unused symbols/terminal returns | PARTIAL: c9e4ebb; entire frontend audit OPEN |
| 02.1 | Canonical MFA factor policy | IMPLEMENTED / ISOLATED: 4ec41d1; login, step-up, team, personal and management consumers. Enrollment-specific fixed TOTP remains to review |
| 02.2 | One invalid-session predicate | IMPLEMENTED: 4dc264a; preserve class compatibility by delegating |
| 02.3 | Validate request policy and response contracts | PARTIAL: ef5d180 validates ID without allocating policy; 2316fe6 workspace response ISOLATED. Other decoders OPEN |
| 03.1 | Direct selectedRecord lookup by key | IMPLEMENTED: 8ac373a; full storage test OPEN |
| 03.2 | Batch registry refresh | IMPLEMENTED: 5ea5e9d; cross-tab storage-event behavior OPEN |
| 03.3 | Share compatible in-flight session checks; fresh checks on invalidation | IMPLEMENTED: 3001aff, 8983cff; tests added at 5bd4f65, not executed here; cookie issuance verification retained |
| 03.4 | Actual Network trace and request counts | OPEN; no browser trace or benchmark |
| 04.1 | Local presentation state | PARTIAL: signup visibility local 60127a3/145b2b1; stale setter fixed 4090238 |
| 04.2 | ChangePassword and DeleteAccount own form lifecycle | OPEN |
| 04.3 | Remove large setter-heavy action signatures | OPEN |
| 04.4 | Consistent session state/ref/storage updates | IMPLEMENTED: 3b69036; restore attempt independent of metadata change; React regression OPEN |
| 05.1 | Separate read loading and mutation busy | PARTIAL: Notifications ef5d180; App sessions, sign-in methods, MFA settings, personal workspace and remaining consumers OPEN |
| 05.2 | Remove duplicate local locks | PARTIAL: Notifications ef5d180; perform returns skipped/completed/failed; remaining consumer audit OPEN |
| 05.3 | Cancellation and stale response protection | PARTIAL: Notifications cancellation, existing TeamRoutes/FE-02 reads; all async mutation scope review OPEN |
| 06.1 | Audit routeHeadings and pageTitles | OPEN: compatibility consumers include content.test.js/routes.test.js; do not delete until full exact-ref audit |
| 06.2 | Remove unused namespace compatibility | OPEN: config/messages.js still imports namespace; scan incomplete |
| 06.3 | Reduce redundant i18n subscriptions | PARTIAL: ActiveSessions, Notifications ef5d180; remaining consumers OPEN |
| 06.4 | Canonical nested language resource | Existing nested resource retained; compatibility cleanup OPEN |
| 07.1 | Static import/unused symbol review | PARTIAL; found dangling setShowPassword in clearProof(), fixed 4090238; full-tree scan hit connector tool-call limit |
| 07.2 | Full npm test and Vite build | OPEN; environment git ls-remote failed DNS, no full checkout |
| 07.3 | Browser regression and measured request counts | OPEN |
| 07.4 | Record decisions and commits | IMPLEMENTED by this checkpoint; update as gates pass |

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

## Next bounded implementation

1. Move password-change and deletion form state to the owning feature. Replace setter-heavy action signatures with input/result contracts while preserving proof cleanup, selected-record guards and session revocation.
2. Separate remaining read operations from global mutation lock. Validate session/page ownership and prevent stale response application. Review the Personal Workspace delete contract and use a dedicated path only after complete caller/import audit.
3. Complete i18n compatibility consumer inventory on the exact topic branch; migrate real callers, delete compatibility exports and implementation/tests that no longer protect a requirement, preserve locale/key/placeholder parity.
4. Calibrate all three auth pages against user reference on actual browser (desktop and narrow viewport). No fake teams, member counts, CAPTCHA, GitHub or SSO controls.
5. Run npm run check and local browser tests; inspect request counts and stale-response behavior. Review topic diff, then integrate dev only after gates pass.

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

Browser checks: Continue (valid/expired/signed-out candidate, empty registry, network failure, cross-tab revoke), register/login/reset/Google/MFA, protected step-up flows, profile edit without redundant restore, Notification read while unrelated mutation is busy, Team/Personal operations and malformed response rejection. Preserve backend authority and inspect Network initiator/request ID, not cookies, proof or credential payloads. No force push or merge performed.
