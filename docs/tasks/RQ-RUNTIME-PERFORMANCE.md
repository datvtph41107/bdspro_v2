# RQ — Runtime correctness and frontend performance

Incident: GET /api/v1/me/profile returned 500 with SQLSTATE 42703; request log reported unmatched route. Local database schema has not been inspected. Migration 31 introduced profile fields required by generated GetUserProfile, and migration 32 extends workspaces. Never delete user data or force migration state to fix this incident.

## P0 — correctness
- [x] Source: derive schema target from embedded migration filenames; reject older, newer, dirty or missing migration state at startup; check readiness.
- [x] Source: correlate safe auth failures with request ID and identify undefined-column category.
- [x] Source: capture matched pattern at the actual ServeMux despite request copies.
- [x] Source: preserve session on unavailable verification after a 401; distinguish profile failure from session verification failure; clear stale restore error after successful retry.
- [x] Source: integration gate uses actual embedded migration target instead of historic 23.
- [ ] Runtime: stop old binary, back up, verify actual DSN/schema, apply missing migrations, verify clean target, restart, verify profile 200 (valid session) or 401 (invalid session).
- [ ] Runtime: check log pattern, request ID, readiness 503 after simulated schema mismatch in disposable DB.
- [ ] Runtime: 500/503/network after session check must not erase account selection or show an expired session. Explicit retry recovers.
- [ ] Run Go tests, sqlc parity and browser gate against isolated DB; check schema metadata separately from actual column drift.

## P1 — route loading and build
- [x] Source: canonical feature registry already uses shared lazy promises; use same loader for App and PublicProfile entry to share the preload promise.
- [x] Existing source: Vite prod build disables source maps and public directory; deploy dist only; per-route closure report.
- [ ] Measure production artifact closure and browser cold/warm waterfall for login, continue, account, profile, team routes; separate initial bytes, chunks, API calls and long tasks.
- [ ] Verify direct navigation and reload; back/forward; denied/expired session; failed chunk; previous release assets retained.
- [ ] Audit static App import graph, i18n resources and shared CSS; move route-specific ownership only if report proves material dependency reduction. No broad speculative prefetch.
- [ ] Inspect built dist for maps, env/credentials, source paths, tooling files; validate cache headers and API no-store, SPA fallback and missing asset 404.
- [ ] Design one authenticated bootstrap read only if measured duplicate session/profile reads justify an API contract change; preserve session identity, revocation and onboarding semantics.

## P2 — performance and release
- [ ] Record cold/warm browser samples, JS transfer and execution, LCP/INP/CLS, API latency p50/p95 and request counts. Establish baseline before choosing budgets; record device/network and repeat count.
- [ ] Measure PostgreSQL query plans with representative synthetic data; no speculative index, cache, queue or concurrency change.
- [ ] Add regression thresholds after baseline, reproducible build and atomic deployment/rollback; do not run Vite dev on public origin.
- [ ] Verify live Google/SMTP and staging headers separately; no claim of production readiness.

Source changes are not runtime verification. This work does not alter migrations, session expiry, cookie transport, or public API response contracts.

## Code-only follow-up
- [x] Source: profile restore includes server-confirmed session identity (GET /me/profile); normal restore uses one HTTP request instead of sequential status + profile. Identity, mode and issuance timestamp are checked before applying profile; 401 recheck and monitor remain.
- [x] Source: SignIn and ContinueAccount are canonical lazy route features; existing initial preparation starts their chunks alongside App.
- [x] Source: account/security/auth action modules load only on explicit interaction. Recheck route and selected account after import and before mutation. No automatic retry or replay.
- [x] Source: account page reads and step-up service load on the owning page, recheck scope before dispatch.
- [x] Source: Vietnamese locale overlay loads on demand; English fallback synchronous, concurrent load shared and latest selection wins.
- [x] Source: dist artifact layout verification on build; locale-aware route report; backend latency report; local atomic frontend publisher with retained hashed assets.
- [ ] Browser/Go/SQLC runtime validation, cold/warm measurements, dependency graph comparison, CSS and global App ownership audit; no measured speedup claimed.
- [ ] Production integrity after development schema reset, deployment header verification, retention sizing, external auth acceptance. Do not deploy this dev baseline to production.

## Database finalization dependency
The transitional runtime layer has been removed in source. Fresh schema 000001–000022 and SQLC regeneration are prerequisites to backend/frontend review. No tests or production deployment executed.

- [x] Source: GET /me/profile now uses one statement snapshot, not three sequential SQL reads. Public response shape unchanged. No benchmark measured.

## Runtime render ownership
- [x] Source: App is a session/navigation and mutation coordinator; auth and workspace render trees are separate lazy runtime modules. Workspace presentation mounts only with validated selection/profile. Auth layout is not an App static import.
- [x] Source: canonical registry prepares runtime, layout and route chunks concurrently. Compact frame policy centralized in route metadata.
- [ ] Browser and artifact comparison after local build; hook/state ownership further changes require evidence rather than speculative splitting.

## Restore and route activation — code-only follow-up
- [x] Workspace route preparation waits for a server-confirmed profile, including the initial Google link callback. Initial loading remains in the auth shell.
- [x] MFA step-up reads wait for a verified profile. Session polling and activity no longer compete with the first selected-profile restore.
- [x] Profile mutation reload uses the same session-validated snapshot contract as startup. A mismatched session is never applied to account UI.
- [x] Auth-only email proof state is no longer passed to the workspace render tree; remove unused scope destructuring.
- [ ] Generate SQLC and run frontend/backend builds on the development workstation. Inspect cold/warm waterfall and verify the Google-link, reload and 500/401 recovery paths. No performance measurements or runtime acceptance claimed.

- [x] Source: simplify session identity reads and active session listing; align complete-token ambiguity rejection across profile, session and sign-in-method queries. This removes redundant lookup layers, not a measured latency result.

## Mailbox proof completion
- [x] Source: mailbox-authorized email change has a distinct auth confirmation route without selecting a session or mounting a workspace. It reuses the existing translated confirmation title and copy. Password-based email change retains its workspace confirmation. Server proof policy unchanged.
- [ ] Runtime: open a mailbox authorization link with no selected session, submit new email, verify confirmation and subsequent verification link.

## Deferred transport and registration scope
- [x] Source: App no longer statically imports auth/session service modules; reset validation, Google operations, revoke/logout and recovery load the transport on demand, checking scope before dispatch.
- [x] Source: registration hook defers auth service and ignores completion/error from a cleared or replaced attempt; check attempt identity before dispatch and applying asynchronous results. MFA transport only loads for MFA completion.
- [ ] Compare production dependency closures to verify actual savings; runtime registration/recovery/OAuth acceptance remains pending.

## Public entry boundary
- [x] Source: shared lazy loader lives outside the application feature registry. Public profile does not initialize the auth/workspace registry through main.jsx. Non-public entry loads bootstrap and registry concurrently; initial protected UI remains deferred until restore.
- [x] Source: route report explicitly includes the asynchronous registry in the non-public bootstrap closure.
- [ ] Build manifest and browser waterfall comparison pending; no transfer-time claim.

## Selected session snapshot reuse (code)
- [x] Login/Continue use a new authenticated profile snapshot rather than confirming with /auth/session and immediately re-reading /me/profile. Candidate-list inspection remains status-only. Session and canonical user identity must both match.
- [x] One-time handoff from confirmation to choose() applies the snapshot to the selected record. The restore effect skips this already-confirmed selection; reload/retry still performs a fresh read. No completed authentication result cache or persistent profile storage.
- [x] A profile 401 obtains fresh session-status evidence to classify invalidity; other failures retain candidates and never authorize workspace. Existing default sessionRuntime.accept confirmation contract remains available.
- [ ] SQLC/build/browser validation and measured request counts remain pending.

## Public profile transport and route CSS edges
- [x] Source: public profile has a dedicated read-only service and response decoder, with no account-service/session-contract dependency. Common HTTP policy remains unchanged.
- [x] Source: PublicProfile, Profile, TeamRoutes and WorkspaceLayout import only their UI modules rather than the broad UI barrel; shared control styling stays with each component. Existing PageFrame styles remain shared (small, common ownership); do not split styles without measured benefit.
- [x] Source: login no longer broadcasts a redundant local invalidation after the candidate registry write; other tab notifications via storage remain. Security mutations retain existing broadcast and recheck behavior.
- [x] Source: build report --from=ROUTE compares static artifact closure sets and reports new JS/CSS/gzip estimate, not browser latency. Vietnamese overlay included in all reported startup closures.
- [ ] Registry access is unavailable in editing environment; generate a real frontend/package-lock.json locally before claiming reproducible installs. No invented dependency resolution.
- [ ] Full CSS/static graph comparison, React execution measurements, build and runtime acceptance remain pending.

## Recovery state ownership
- [x] Source: usePasswordRecovery owns reset proof, validation/retry, recovery mail requests and reset mutation. App owns only route transitions, notices and reconciliation of revoked sessions after the committed mutation. AuthRuntime consumes the recovery contract instead of individual setters.
- [x] Source: validation checks revision, route and AbortSignal both before dispatch and before applying a result; retry enters loading synchronously. Reset submission uses the email and token from the same proof, not the mutable sign-in field.
- [ ] Runtime review: recovery mail, valid/invalid link, retry and session revocation after reset. No build or test run.

## Startup target and mutation scope
- [x] Source: page/team ID are one startup target associated with the initial selected record; explicit account selection discards the target. Successful reload retains the original deep link, but a replacement account does not inherit it.
- [x] Source: fresh selection snapshot applies the registry refresh once; recovery send/reset errors from cleared attempts do not overwrite another screen. Successful reset consumes the local proof before session reconciliation, avoiding a repeated submission if reconciliation fails.
- [ ] Local review of deep-link reload, failed restore followed by another account selection, recovery and reset completion. No runtime verification claimed.

## Google OAuth ownership
- [x] Source: useGoogleConnection owns callback consumption, OAuth start/redirect and Google link/unlink dispatch; App retains session acceptance and mutation reconciliation. Navigation clears the callback and invalidates the active revision.
- [x] Source: capture route, selected session and revision before dynamic import; check before dispatch and redirect. A superseded primary login response may register a server-issued session candidate but cannot replace the selected account.
- [ ] Verify Google login/register/link/unlink and MFA continuation locally, including callback failure. No runtime/CI/test execution.

## Account mutation ownership
- [x] Source: useAccountChanges owns email proof/form state and password, email, deletion and profile dispatch. App keeps explicit callbacks for session registry reconciliation and navigation, not request implementation.
- [x] Source: each mutation captures page, selected record and proof revision before import; step-up remains required for existing sensitive operations. Mailbox reads reuse matchesProfile rather than duplicate session and user identity comparisons.
- [x] Source: successful password/email/Google mutations transition the originating UI before broadcasting/rechecking other sessions; a superseded screen cannot trigger a later selection change. Backend authorization remains unchanged.
- [ ] Runtime review: email mailbox and password flows, profile save, deletion, Google connection, cross-tab revocation and failure handling. No build or tests executed.

## Primary login ownership
- [x] Source: usePrimaryLogin owns password dispatch, shared Google/password primary result classification, MFA proof/expiry, and factor completion. App only accepts the verified session or navigates to the MFA screen.
- [x] Source: factor dispatch checks the originating route/session/revision again after its nested service import. A completed factor consumes local proof before session confirmation; obsolete requests cannot select their session.
- [ ] Local runtime acceptance of primary login/MFA success and expiry; no changes to MFA enrollment availability or server security policy. No build/test execution.

## FE-ROUTER-001 — declarative route composition
- Source: React Router DOM 7.15.1 declared; App is composition root. Canonical pages registry binds each ID directly to its route component loader, URL, layout and access policy. Nested Auth/Workspace layouts use Outlet; session and guest gates are executed, not unused metadata.
- Source: browser matching/history use React Router matchRoutes/generatePath/useNavigate. Durable paths and aliases preserved. Proof screens use in-memory render locations only; browser history contains no proof or flow state. Public profile remains an independent entry as before.
- Source: remove old AuthRuntime/WorkspaceRuntime render dispatchers and named component registry. Each route module connects its own view to relevant context; team route chooses its view through the declaration. Workspace state lives in the workspace shell; account read effects live in the three owning route modules.
- Limitation: cross-route auth/account proof and action hooks remain in ApplicationProvider, to preserve existing flow state and reconciliation. This is an intermediate architecture; not all feature hooks have route-local lifetimes. Review feature ownership before marking complete.
- No npm lockfile created (registry DNS unavailable), no Vite build, SQLC, browser runtime or CI executed. Route contract requires local installation and manual verification.

- Source: sensitive forms mount their own step-up read and proof state; mutations receive the scoped proof explicitly, not through a global App step-up object. Existing backend MFA policy unchanged.

- FE-ROUTER-001 source follow-up: separate route groups, application composition, session reconciliation owner and cross-route proof owner. Cross-route flows remain mounted intentionally pending lifetime/measurement review; no measured render or bundle improvement claimed.

- Source: consolidate team bindings, make route data readers explicit and use React Router matching for public URL. No new state-management dependency.

- Source: remove application-wide password/delete/profile mutation dispatch, keeping cross-route email proof state in useEmailChange. Public entry renders the matched route rather than a hard-coded PublicProfile. No runtime benchmark claimed.

## Release ownership and retention
- [x] Source: publish validates original artifacts and served snapshots, locks publication/rollback/prune, atomically switches current; retains recent original builds and their hashed assets instead of copying all prior assets forever. Explicit rollback and manual prune commands; defaults five releases and seven days, current protected. Legacy release roots refused. Caddy allows only GET/HEAD assets and negotiates zstd/gzip. No deployed environment changed; validate Caddy and run release smoke checks locally.

- [x] Source: lazy flow owners replace globally mounted identity hooks; local UI clocks stop hidden-tab intervals and no longer tick ApplicationProvider. Flow providers remain outside PageFrame layout changes. Canonical action error scope includes navigation epoch and selected record. Locale resources remain single canonical JSON per language, with namespace subscription for view copy; defer payload splitting until artifact measurement (English 49,169 bytes, Vietnamese 57,121 bytes source, not transfer size).

- [x] Source audit: inspected 55 JSX views/components/layouts; 39 files updated to import owning controls directly and/or select translation resource namespaces. Scoped selection uses the existing useResources(namespace, section) contract, not the retired useCopy alias. Shared global foundations remain intentional. No claim about tree-shaken bundle bytes before build.

- [x] Remove unused shared UI barrel and the external step-up reset setter. Preserve origin page when classifying an asynchronous 401. Source-only review; no test suite or build executed. Remaining: lockfile, actual dependency graph/artifact and render measurements, complete dead-code verification after local build, SQLC and runtime acceptance.

## Direct migration and Vite JSON loading
- Migration Makefile targets execute golang-migrate directly; custom migration wrapper, fingerprint and table-pair checker are removed. Startup/readiness retain version and dirty checks. A fresh DB is required for the renumbered development baseline.
- Locale files use Vite's ordinary JSON imports, without native JSON import attributes. Vietnamese remains lazy. Vite/browser build not yet verified; existing direct Node imports of store.js require Vite processing or a separate test adjustment.
