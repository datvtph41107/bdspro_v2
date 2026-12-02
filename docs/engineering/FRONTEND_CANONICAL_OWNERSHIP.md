# FE-03 — Code minimality, canonical ownership and authentication UI

Baseline: FE-02 checkpoint 1de309ff5f80c2506f54fdce4c0e7cd7186bc58a.
Topic: refactor/fe-02-runtime-foundation. Do not merge to dev/main until the acceptance gates pass. Source checkpoint for this document: e8d7804aa7269fcd1de1391d13441c5f292aeb39.
Scope: frontend only. No changes to backend, dependencies, database, OAuth, session lifetime, cookie transport or MFA verification algorithms.

## Requirement and acceptance tracker

IMPLEMENTED means the named source change exists; ISOLATED means only the named test was executed on exact copies matching Git blobs. PARTIAL means some consumers remain. OPEN means no sufficient evidence. No integrated acceptance claim.

| ID | Requirement | State / evidence |
|---|---|---|
| UI.01 | Common authentication background, layout and card | IMPLEMENTED: 17f952a, 449c272, d8394f3, 9f114ce. Visual equivalence, responsive layout, dark mode OPEN |
| UI.02 | Continue groups by real account email; candidates remain untrusted | IMPLEMENTED: cb0cd30, 09e6031. Browser selection, remembered/expired and empty-state regression OPEN |
| UI.03 | Sign Up / Sign In / Continue visual parity with reference | IMPLEMENTED: d5533dc responsive signup split layout, shared shell/card, signin controls; browser visual acceptance OPEN |
| 01.1 | Remove Team-only logic from Personal Workspace | IMPLEMENTED: a51797a. Backend workspace.go prohibits those actions for personal kind; path rename and browser regression OPEN |
| 01.2 | Remove compatibility exports only after consumer audit | OPEN: complete exact-branch consumer inventory not available |
| 01.3 | Remove unused symbols/terminal returns | PARTIAL: c9e4ebb; entire frontend audit OPEN |
| 02.1 | Canonical MFA factor policy | IMPLEMENTED: 4ec41d1 and e8d7804 cover login, step-up, team, personal, management and enrollment input; no server policy change |
| 02.2 | One invalid-session predicate | IMPLEMENTED: 4dc264a; preserve class compatibility by delegating |
| 02.3 | Validate request policy and response contracts | PARTIAL: ef5d180 validates ID without allocating policy; 2316fe6 workspace response ISOLATED. Other decoders OPEN |
| 03.1 | Direct selectedRecord lookup by key | IMPLEMENTED: 8ac373a; full storage test OPEN |
| 03.2 | Batch registry refresh | IMPLEMENTED: 5ea5e9d; cross-tab storage-event behavior OPEN |
| 03.3 | Share compatible in-flight session checks; fresh checks on invalidation | IMPLEMENTED: 3001aff, 8983cff, e8d7804; Continue now shares inspection, forces fresh read, and distinguishes unavailable from invalid. Integrated tests OPEN |
| 03.4 | Actual Network trace and request counts | OPEN; no browser trace or benchmark |
| 04.1 | Local presentation state | PARTIAL: signup visibility local 60127a3/145b2b1; stale setter fixed 4090238 |
| 04.2 | ChangePassword and DeleteAccount own form lifecycle | IMPLEMENTED: 49b313b; form-local state, secret cleanup, identity-keyed component; integrated regression OPEN |
| 04.3 | Remove large setter-heavy action signatures | PARTIAL: 49b313b migrates password change/deletion to input contracts; email and other actions OPEN |
| 04.4 | Consistent session state/ref/storage updates | IMPLEMENTED: 3b69036; restore attempt independent of metadata change; React regression OPEN |
| 05.1 | Separate read loading and mutation busy | IMPLEMENTED for Notifications, Sessions, Sign-in Methods, MFA Settings, Personal Workspace: ef5d180, 5e37b07, 14621d4; other consumer audit OPEN |
| 05.2 | Remove duplicate local locks | PARTIAL: Notifications ef5d180; perform returns skipped/completed/failed; remaining consumer audit OPEN |
| 05.3 | Cancellation and stale response protection | PARTIAL: page/session scoped account reads, personal reads and security status, stale error scope and Continue guard; all mutation scope review OPEN |
| 06.1 | Audit routeHeadings and pageTitles | OPEN: compatibility consumers include content.test.js/routes.test.js; do not delete until full exact-ref audit |
| 06.2 | Remove unused namespace compatibility | OPEN: config/messages.js still imports namespace; scan incomplete |
| 06.3 | Reduce redundant i18n subscriptions | PARTIAL: ActiveSessions, Notifications, TeamRoutes; remaining consumers OPEN |
| 06.4 | Canonical nested language resource | Existing nested resource retained; compatibility cleanup OPEN |
| 07.1 | Static import/unused symbol review | PARTIAL: 14 changed JS/JSX/JSON files checked against exact tree (12 code files + 2 JSON); no missing relative imports or listed stale App symbols; full frontend audit OPEN |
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

## Next bounded implementation

1. Complete exact-branch compatibility inventory (routeHeadings/pageTitles, namespace, getCopy/useCopy and config/messages). Do not delete public interfaces before locating all consumers.
2. Migrate remaining setter-heavy actions and form owners, especially email change, OAuth link/unlink, profile and recovery; preserve security invariants and proof clearing.
3. Review remaining read/mutation scopes, duplicate locks, stale response handling and other decoders. Do not use a generic wrapper merely to reduce line count.
4. Complete visual/browser acceptance against reference screenshots, including footer, desktop/narrow viewport, dark mode and real account flows.
5. Run npm run check and browser network trace; review exact branch diff before integration. No force push or merge.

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
