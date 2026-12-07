# REQ-06 — Component routing and performance contract

Baseline: `19a6d07a6fe88cc6f481a599438ec427c30055b9`. The first migration follows Lumi-CT's direct component declarations without copying its authentication implementation. JavaScript remains the runtime language in this migration; TypeScript/form migration is separate.

## Developer contract

- Import a view or layout by its public directory entry: `import SignIn from '~/views/auth/SignIn'`. Vite and jsconfig share the same alias.
- Bind `component: SignIn, layout: AuthLayout` in the relevant route group. Route IDs, browser paths and policies belong to the existing lightweight policy registry, not a second copy in component bindings.
- A view folder owns its connected entry and private presentation. Keep separate content only while it has a real responsibility. The connected public entry is the target of route imports; shared presentation must be explicitly exported.
- Layout folders own composition and presentation. Preserve the selected-session key, flow boundary, route-specific error isolation and nested Outlet. No routes/screens or standalone route shells.
- Auth/workspace code is loaded by group. One cached import promise per group is shared between preload and React.lazy. Flow providers and optional features keep independent deferred boundaries. The public profile entry remains isolated. Route objects are compiled once when each group is evaluated.
- This trades some initial within-group bytes for fewer per-view lazy wrappers and direct symbol navigation. Do not claim a net startup improvement without measuring a production artifact and browser. Protected session restore still uses the auth loading route; it does not preload the workspace group before session confirmation.
- On registration, the actual responsive showcase slot is observed; a zero-sized hidden slot does not mount or import ProductShowcase. No duplicate JavaScript breakpoint. Resize observer and resize fallback are cleaned up.

## Source migration

All 45 auth/workspace route declarations keep their original IDs and policy fields. The 36 former screen adapters/presentation modules are relocated into their owning views. Existing presentation implementations are retained as local Content components where necessary, rather than rewriting behavior during relocation. AuthShell and WorkspaceShell composition are relocated into their layout folders. Existing transport, session, proof and backend contracts are not changed.

## Local artifact comparison

```sh
npm run build
npm run build:report -- login
npm run build:report -- register --viewport=desktop
npm run build:report -- register --viewport=mobile
npm run build:report -- account --from=login
```

The report models static closure plus the declared deferred view, declared flow and desktop signup showcase. It does not measure browser request scheduling, runtime API calls, cache hits, LCP or animation frame rate. Existing build/architecture checks are retained and adapted to the directory alias and colocated entry/content convention. No new test suite, CI or dependencies are introduced. Production build/browser acceptance remains unverified until run locally.

## Remaining engineering scope

Canonical navigation revision and operation results, capability-specific contexts, service/form type contracts, workspace query/command ownership, all-source formatting and TypeScript migration remain separate work. Existing connected entry/content pairs are not automatically a reason to preserve a wrapper; review actual ownership and consumer count before merging. Public-profile routing retains its independent entry. No claim of complete REQ-06 or measured performance improvement.

## Public navigation contract

Views and layouts use `navigate(page)` or `navigate(page, { teamId, replace, restart })`; no positional IDs or booleans, no separate workspace navigation API. A same-target workspace link is a no-op unless restarted explicitly. Flow providers use their internal proof-preserving transition capability, not public navigation. This changes no route ID, path, policy or lazy binding. See [operation lifecycle](FRONTEND_OPERATION_LIFECYCLE.md) for revision and proof ownership.

## Selective deferred views (TD-029)

Do not split all 45 routes into individual chunks. Preserve the ordinary direct bindings and two primary route groups. MFA enrollment and management are exceptions because their specialized UI is not needed on ordinary workspace entry. The loader declarations in route-groups.js own import targets and artifact entries; workspace policy marks the deferred view. load.js shares one lazyFeature instance per declared feature for navigation preparation and rendering; regeneration and disable share the management instance. report-build includes these roots only for their declared routes. The QR renderer remains local to enrollment; no external service, speculative preload or automatic retry. Enrollment's UI clock runs only in the pending setup step. Source graph intent only; actual Rollup chunk ownership and browser performance require the existing local artifact report and manual acceptance.

## Explicit visual heading bindings

The 45 auth/workspace route bindings now declare heading: PageHeading, a feature-local component (SignUpHeading), or null for view-owned heading. Layout passes the display page heading into PageFrame; no implicit test of team/heading policy. Existing route copy key and document.title remain shared. See [developer traceability](FRONTEND_TRACEABILITY.md) for local margin and catalog lookup. Source-only, runtime acceptance pending.

## Navigation admission and render lifetime (NAV-01–NAV-06)

Current contract supersedes older heading/route-owner descriptions above. React Router owns browser history; Redux owns the admitted page, team and visit revision. Route resolution lives in routes/location.ts, orchestration in useRouteNavigation.ts and ApplicationProvider.jsx. No new router or dependencies.

- Reject a guest route while a session is selected before committing a new Redux visit. Retain the exact session route, team ID and proof scope. Explicit Add account, Switch account and Sign out still release selection through the session controller. Without selection, private requests go to Continue Account and remain blocked pending verification.
- History replace does not mean restart. Same durable page/team requests do not change revision, preload, reset forms, or invalidate session-scoped cache. Explicit restart remains available. Transient proof screens retain their own history handling.
- RouteRenderer matches the admitted Redux view, not an unadmitted browser URL. Keep WorkspaceLayout and the existing nested Outlet; PageVisitBoundary resets on genuine page/team/session/revision changes. Do not retain private DOM after session invalidation.
- Direct document navigation is different from an SPA transition. Persist a single tab-local, exact-session-scoped durable pathname hint in sessionStorage, clear on selection change, validate against known private routes on startup. Do not persist forms, proof URLs, tokens or credentials. Restore the last route for a guest URL only when the selected session is confirmed by the existing restore pipeline. A document reload cannot preserve unsaved React state.
- Keep existing module-scope lazy loading and shared import promises, RTK Query session scopes and native fetch cancellation. No blanket memoization, speculative imports, fake loading delays, animation workaround or cache lifetime changes without production measurements.

### Acceptance and measurement

Reference: https://react.dev/learn/preserving-and-resetting-state ; https://reactrouter.com/api/hooks/useNavigate ; https://api.reactrouter.com/v7/interfaces/react-router.NavigateOptions.html .

- Unit: route target decision table, same-target equality and last-route isolation.
- Browser gate: reject sign-in/sign-up/continue/forgot history destinations from Profile while retaining the same header and input DOM nodes, unsaved draft, timeOrigin and zero new document requests. Check normal Account/Profile Back and Forward without remounting header. Direct guest URL document navigation restores Profile with fresh session confirmation.
- Production manual baseline: npm run build; npm run build:report -- account --from=login. DevTools Network Doc filter; Performance and React Profiler record warmed Account/Profile/Notifications transitions; compare document count, commit/remount count, request count, transferred bytes and interaction timing. Do not claim latency improvement until measured on the same artifact/device/network. Build, unit and browser gate execution remain pending.

## Identity entry and browser-session admission

- Login and Continue Account use a non-secret UUID v4 query parameter named authFlowId. It correlates a tab-local interaction, persists across reload and Login/Continue transitions, and is discarded on leaving those entries. No user-supplied query value is adopted. Query repair uses replace, not a visit restart; the identifier is neither server-side transaction state nor an authentication capability. Registration, private routes and proof links do not carry it. Storage or UUID-generation failure must not block authentication.
- Existing OAuth state, PKCE, browser proof and backend one-time request consumption remain independent; see RFC 9700 (https://www.rfc-editor.org/rfc/rfc9700.html). Postman documents simultaneous accounts but does not publish its authFlowId implementation; BDSPro intentionally uses its own public correlation contract.
- Continue Account renders neutral loading before a verified row exists. Empty successful verification replaces the URL with Login; failure remains retryable and is not logout. Back to your accounts is Login-only and requires a verified candidate. No remembered signed-out accounts. A fresh profile read is mandatory on selection.
- Fresh discovery response supplies candidate evidence for that check only. Matching returned records do not trigger duplicate session-status requests; missing or changed registry entries retain individual verification and cleanup. Existing route/restore revision fences and cross-tab monitor remain authoritative. This reduces request count by construction, not measured latency. No new backend endpoint, schema or runtime dependency.
- Acceptance: UUID lifecycle, query repair with preserved draft/document, direct chooser after final logout, no Back without valid candidates, registration and private routes without query, and no repeated status read for a discovered identity. Unit/browser tests added; execution pending.

### Superseding decision: remove non-functional authFlowId

The previous identity-entry UUID experiment is retired: no server consumer, no transaction semantics, no measurement benefit. Canonical identity URLs are /sign-in and /continue without the extra query. Legacy metadata is discarded; history query repair uses replace without restarting the visit. Keep verified discovery, fresh selection confirmation, empty chooser redirect and proof isolation. The earlier Identity entry section is historical.

## NAV / WS / PL — direct address entry and independent tab selection (baseline 782b800)

User scenario: same tab authenticated at /account/ then type /continue; separate tab opens chooser and selects another active account. Distinguish stale browser URL from actual lost selection. The latter separate-tab behavior is intended, not a vulnerability by itself.

- Existing bootstrap already resolves guest addresses to last durable private route (or /account), and route admission rejects guest navigation with a selection. Two possible gaps: canonical URL replacement only after Router mount; shared registry absence made selectedRecord return null even with tab metadata and a valid cookie. Exact cause on user's machine is not reproduced.
- Normalize selected proof-free durable startup path using the same route config/path functions before BrowserRouter mount, preserving history.state and replacing rather than pushing. On successful profile restoration reconcile the live canonical destination without restart. Proof entry, unknown/expired sessions, explicit Add/Switch Account, guest tab and onboarding remain subject to existing rules.
- Missing shared metadata now permits exact tab candidate restoration only; conflicting stored identity still returns null. Server profile must match session ID, creation time, mode, user ID and email before rendering. Valid profile rebuilds registry. Invalid session clears candidate and selection; network failure is retry, not logout. A tab without selection cannot silently choose a cookie.
- Multiple tabs may intentionally select different sessions for same or different accounts. Cookies are browser-origin scoped; explicit X-BDSPro-Session selects the credential, backend verifies ownership. Redux/RTK cache per document, sessionStorage selection per top-level context (browser duplication/opener may copy initial storage; not a security boundary). Do not claim all newly created tabs are necessarily empty. Same session revoke affects all its tabs; other accounts must survive. Same-origin XSS prevention remains required.
- Browser regression added for /account/ -> /continue and /sign-in, /sign-up, delayed profile with missing shared metadata, correct selected header per tab, fresh tab selection and independent identities. Existing gate also covers logout propagation. No real profile/data shown before verification. No forced loading delay; held response is test-only. Unit route and storage cases added.
- No runtime build/test executed or reproduction on localhost; no backend/schema/dependency changes. SQLC drift and older fixture expectations remain blockers for full gate. PL visual acceptance still open.
