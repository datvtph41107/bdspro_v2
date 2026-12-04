# REQ-06 — Canonical source and technical debt master tracker

Baseline: 19a6d07a6fe88cc6f481a599438ec427c30055b9 (before component routing).
Inventory checkpoint: 50594b03736d2e15b170e8771d77337fed210d94 (597 tracked files; 267 hand-written production JS/JSX modules; 40 hand-written root Go implementation files; 23 SQL query files). Counts are historical, not current-tree assertions. Lumi-CT is the developer-contract reference, not a security implementation to copy.

Status: CODE = source change delivered, runtime acceptance outstanding; PARTIAL = incomplete consumer migration/policy; OPEN = not implemented in this refactor. Do not treat CODE as PASS. No new tests/CI in this phase. No new feature should introduce another implementation of a foundation being replaced.

| ID | Requirement | Status | Source / closure criterion |
|---|---|---|---|
| REQ06-00 | Canonical contract baseline | PARTIAL | This tracker and engineering ownership docs; consolidate conflicting historical rules |
| REQ06-01 | Language and developer foundation | PARTIAL | Vite/jsconfig alias implemented; choose TS migration and dependency lockfile |
| REQ06-02 | App, routes, layouts | PARTIAL | 45 auth/workspace bindings, grouped loads with selective MFA deferral, no independent screens/shells; named navigation contract delivered, runtime acceptance remains |
| REQ06-03 | Component foundation | PARTIAL | Native primitives; props, shared control styling and contracts remain |
| REQ06-04 | Form and validation | PARTIAL | Existing controlled validation; choose one form engine and migrate |
| REQ06-05 | Core and services | PARTIAL | Explicit HTTP scopes/decoders; typed wire and storage contracts remain |
| REQ06-06 | State and operation lifecycle | PARTIAL | Route revision, shared account scope, stale results, feedback and flow capability ownership; remaining caller migration and Session/Feedback context review |
| REQ06-07 | Authentication | PARTIAL | Preserve flow proofs; inspect remaining guards and form/service bindings |
| REQ06-08 | Account and security | PARTIAL | Read readiness and sensitive action owner; finish all mutation callsites |
| REQ06-09 | Team and workspace | PARTIAL | Account scope shared; query/command boundary still mixed |
| REQ06-10 | Presentation and motion | PARTIAL | Responsive optional mount; timeline and resource ownership remain |
| REQ06-11 | Go backend | OPEN | 40 root implementations structurally inspected; CA-20–28 concrete password, admission, transaction, outcome, signature, SQL and schema backlog; no implementation yet |
| REQ06-12 | Full source canonicalization | OPEN | Symbol/consumer inventory, legacy elimination, artifact and runtime acceptance |

## Whole-repository audit checkpoint (2026-12-04)

Pinned source `c1ff0bc45788404d6b3ee76b366101b742316458`: 601 tracked files, 269 production frontend modules, 26 Content.jsx, 40 root Go implementation files, 22 migration pairs, 23 SQL query sources. See [full file inventory](REQ-06-FILE-INVENTORY.md) and [30 concrete audit findings / ordered execution queue](REQ-06-SOURCE-AUDIT.md). Finding IDs map to existing 40 TD items and do not inflate the count. Status remains 5 CODE, 21 PARTIAL, 14 OPEN; this is an audit, not runtime or source implementation acceptance. The next active slice is S1 scoped operation/admission and stale-result consistency. No new tests/CI, dependencies or runtime code in this audit.

## Remaining debt register

| ID | Priority | Work | Status | Evidence / next closure step |
|---|---|---|---|---|
| TD-001 | P0 | Browser storage failure policy | CODE | session-store.js: last known whitelisted metadata, sticky document-local degradation, no persistent credential fallback; verify blocked storage, quota and reload |
| TD-002 | P0 | Session monitor and async rejection | CODE | session.js/useSession.js: catch monitor and feedback failures, stop activity continuation after disposal, safe diagnostics; verify unavailable paths |
| TD-003 | P0 | Session identity | CODE | sameRecord delegates identity to sessionKey; matchesSession/profile keep distinct wire checks; measure candidate projection if needed |
| TD-004 | P0 | Route revision across consumers | PARTIAL | useAccountScope shared by account query/route action/notifications/settings/team entry; Continue, logout and revoke capture originating route revision; audit remaining content and auth guards |
| TD-005 | P0 | Mutation admission and stale result | PARTIAL | useAction rejects stale scope before admission/feedback; useRouteAction and session chooser/logout/revoke migrated; invalid-session and committed revocation reconciliation preserved; legacy mutations remain |
| TD-006 | P0 | Readiness guard | PARTIAL | Notifications, AccountSettings, ActiveSessions, AuthorizedApps, MFASettings now check current read attempt; remaining consumers require review |
| TD-007 | P0 | Flow transitions and feedback | PARTIAL | Previous route/proof revision work; audit 401/reconciliation and intentional transitions |
| TD-008 | P0 | Production schema integrity | OPEN | main.go production guard remains; integrity, migration parity and approval needed |
| TD-009 | P1 | TypeScript foundation | OPEN | No TS dependency added; migrate one subsystem and all consumers per slice |
| TD-010 | P1 | Reproducible install | OPEN | Generate lockfile with actual registry access; do not fabricate |
| TD-011 | P1 | Formatting and naming | PARTIAL | Agree source style, gofmt and frontend formatting; avoid mass style-only rewrite hiding semantics |
| TD-012 | P1 | Import/export | PARTIAL | Alias configured, old relative imports remain; verify public entries and unused symbols |
| TD-013 | P1 | Typed route bindings | PARTIAL | Policy/binding parity checked at group load; type checks pending |
| TD-014 | P1 | Public navigation API | CODE | Named navigate options, workspace navigation merged, proof-preserving transitions removed from public navigation context; runtime acceptance pending |
| TD-015 | P1 | Capability contexts | PARTIAL | Auth/Account/Clock root shapes fixed; four dedicated flow capability contexts, 13 consumers migrated; remaining Session/Feedback context breadth and compile-time type contracts |
| TD-016 | P1 | App composition | PARTIAL | Flow draft/proof lifecycle and feedback state moved to their owners; session projections owned by controller; root retains cross-subsystem routing/history coordination, runtime acceptance pending |
| TD-017 | P1 | Component props | PARTIAL | Native props and JSDoc; type enforcement pending |
| TD-018 | P1 | Form engine | CODE | Existing useFormValidation chosen as sole controlled-form validation lifecycle; no new engine or dependency |
| TD-019 | P1 | Field binding | PARTIAL | Native field binding migrated across auth/account/security/team/workspace; normalized factor and radio-group review remain |
| TD-020 | P1 | Validation and errors | PARTIAL | Single-pass domain rule evaluation and server field clearing in native binding; remaining specialized controls and runtime review |
| TD-021 | P1 | Email OTP versus MFA | OPEN | Remove cross-domain factor naming dependency without changing proof policy |
| TD-022 | P1 | Content component review | PARTIAL | 23 Content.jsx after removing 3 thin auth wrappers (26 at audit baseline); remaining per-pair decisions in CA-10 |
| TD-023 | P1 | Feature-local hooks/actions | PARTIAL | Sensitive action UI moved into StepUpFields public owner; remaining app/actions and flow hooks |
| TD-024 | P1 | Workspace query/command | PARTIAL | TeamRoutes owns command admission and view contract; query/command implementation still colocated |
| TD-025 | P1 | Service input/output | OPEN | Replace ambiguous positional signatures with typed operation contract |
| TD-026 | P1 | Wire decoder ownership | PARTIAL | Profile save and mailbox reauth acknowledgements decoded; registration delivery/error ownership and remaining service contracts still under review |
| TD-027 | P1 | Operation result migration | PARTIAL | Explicit stale marker exists; remaining business guards and reconciliation |
| TD-028 | P2 | Context render propagation | PARTIAL | Memoized selected context values; measure actual renders |
| TD-029 | P2 | Chunk/preload measurement | PARTIAL | Grouped imports plus selectively deferred MFA enrollment/management; shared preload and artifact roots; cold/warm evidence absent |
| TD-030 | P2 | Read duplication and cancellation | PARTIAL | Scoped read and account scope; measure duplicate requests; no speculative cache |
| TD-031 | P2 | Showcase timeline | OPEN | CSS and WAAPI coordination remains |
| TD-032 | P2 | CSS/i18n/unused symbols | PARTIAL | Earlier lexical audit only; repeat on current source, inspect symbols and actual selectors |
| TD-033 | P1 | Go signatures and formatting | OPEN | issueSession, workspaceID and hand-written files |
| TD-034 | P1 | Go responsibility | OPEN | authService dependency and consumer inventory |
| TD-035 | P1 | Transaction/error outcomes | OPEN | Preserve intentional commit-on-business-failure and one-time proof consumption |
| TD-036 | P1 | Admission ownership | OPEN | Trace every acquire/release and duration |
| TD-037 | P1 | SQL results | OPEN | Evaluate typed sqlc rows versus JSON assembly; never hand-edit generated code |
| TD-038 | P2 | Query plan measurement | OPEN | Representative data and EXPLAIN before index/cache changes |
| TD-039 | P1 | Legacy elimination | OPEN | All callers migrated, old implementation removed; no permanent dual contract |
| TD-040 | P0 acceptance | Build/manual acceptance/docs | OPEN | Real build, type checks when TS introduced, local runtime and deployment evidence |

## Current runtime policy

- Browser storage is a persistence mechanism for public session metadata, not authentication evidence. If localStorage or sessionStorage throws, the document uses the last successfully captured metadata and subsequent in-memory mutations. It never copies legacy credential values. Degraded persistence is sticky until reload; no merging from a possibly stale persistent registry. Cross-tab discovery, reload persistence, and durable cleanup cannot be guaranteed when storage is blocked. Backend validation/revocation remain authoritative. Optional remembered account metadata has its own best-effort policy.
- Session monitor catches unexpected callback failures without expiring an account or replaying writes. Fixed diagnostic categories carry no account, credentials, proof or request body. A later normal poll can retry. Activity feedback is not delivered after monitor disposal.
- Account scope captures selected record, route revision and mounted owner. Read readiness guards explicit mutations; old view acknowledgements cannot update a replaced snapshot. Unauthorized errors from a route mutation still go through reconciliation, not stale suppression.
- useAccountRead accepts a reader and enable policy; it owns scope acquisition instead of having every caller pass page/session refs. Step-up rendering and proof binding live in the security StepUpFields owner, not routes.
- Notification grouping is derived once per response snapshot, not repeatedly filtered by group during each render. This is a code-level reduction in redundant work, not a measured latency claim.

## Acceptance and decisions

This increment does not alter backend API/schema, cookie or OTP policy, dependencies, product theme, CI, or test suite. Source/import checks are not runtime acceptance. Validate storage denied before bootstrap, write quota failure after cookie issuance, invalidated candidate removal, account switch/clear in degraded mode, reload and multi-tab behavior, monitor callback rejection/disposal, A→B→A, snapshot refresh before mutation, session revocation, Google and MFA operations locally. Production startup guard remains in force. No production performance improvement is claimed without measurements.

Current owner references: [component routing](../engineering/FRONTEND_COMPONENT_ROUTING.md), [operation lifecycle](../engineering/FRONTEND_OPERATION_LIFECYCLE.md), [runtime performance](RQ-RUNTIME-PERFORMANCE.md), [security tracker](RQ-IAM-SEC-TRACKER.md). Historical acceptance does not transfer to a changed revision.

## Flow context checkpoint — TD-015 / TD-016

Source revision: `e190df17c9481915556aca91e4f6c6e4080a5cdd`. Root `useAuth()` and `useAccount()` retain their established names but now expose only fixed draft contracts. `useClock()` exposes cooldown deadline operations only. `useFlowControl()` owns flow cancellation/startup and proof clearing. The new declaration-only `app/flows/context.js` exports `useLoginFlow`, `useRecoveryFlow`, `useEmailChangeFlow`, and `useGoogleFlow`. No flow overrides AuthContext, AccountContext or ClockContext. Login clock ticks are local to LoginFlow, and private begin/clear methods are not exported to views. Thirteen view consumers were migrated atomically with providers. Static review matched 15 route bindings using these capabilities to the required flow policy, and checked all 24 Content.jsx modules for legacy root context calls; none found. These are source checks, not a production build or browser acceptance. Session/Feedback subscription boundaries, public navigation signature and TypeScript remain open.

## Scoped admission checkpoint — TD-004 / TD-005

Continue Account selection/retry, logout, revoke session(s), and shared route actions now reject superseded callers before claiming operation admission or clearing feedback. The session controller owns chooser commands; logout and revoke recheck the original rendered session/route after deferred transport import. This is a source change only; TD-004 and TD-005 remain PARTIAL until remaining callers are audited and manual acceptance is recorded. See [operation lifecycle](../engineering/FRONTEND_OPERATION_LIFECYCLE.md).

## Team command admission checkpoint — TD-005 / TD-006 / TD-024

TeamRoutes now owns command admission for create, switch, invitation response, change, leave and revoke. Commands require the originating ready read attempt (except create), and refresh invalidates it synchronously. TeamProfile, TeamMembers and LeaveTeam no longer receive raw perform; form cleanup uses the returned operation status. Backend team access and reconciliation rules are unchanged. TD-005/006 remain PARTIAL; TD-024 is PARTIAL because reads and commands still live in the same owner, with no independent query/command module extraction yet. Manual acceptance remains pending.

## Operation/feedback context checkpoint — TD-015 / TD-028

OperationContext now owns the `{busy, perform}` subscription contract, sourced from the existing useOperationFeedback/useAction owner. FeedbackContext is limited to presentation status and field errors/actions; all migrated consumers use the narrow hook(s). No duplicate operation state or legacy combined hook is introduced. This is a source-level subscription change, not a measured render improvement. TD-015/016/028 remain PARTIAL: SessionContext, feedback setters versus presentation state, public navigation and runtime/profiling acceptance are outstanding.

## Selected-session and candidate capability checkpoint — TD-015 / TD-016 / TD-028

The broad SessionContext is replaced by narrow selected identity/profile, candidate inspection and session command contracts from the existing controller. Twenty-three changed consumer files now access the corresponding hooks; read-only consumers keep useSession without the old aggregate contract. Selected state and chooser projections are memoized; commands preserve existing render-bound captures. Expiry setters remain private to ApplicationProvider. Source-only migration, no measured render improvement. TD-015/016/028 remain PARTIAL pending remaining feedback/action and navigation review, session command lifecycle optimization where proven safe, and manual runtime/profiler acceptance.

## Navigation contract checkpoint — TD-014

Public `navigate(page, { teamId, replace, restart })` replaces positional navigation and navigateWorkspace. Internal `commitRoute` owns browser routing; flow providers use `transition` from FlowContext to preserve proofs. Workspace same-target links are no-ops by default; ordinary auth navigation restarts, replace defaults to restart, and callers can request a same-workspace restart explicitly. History blocking and one-time startup restoration use the internal commit without proof cancellation. Source migration only (CODE); manual acceptance required for auth flows, team links, same-page restarts, browser history and startup deep links.

## Application composition checkpoint — TD-016

ApplicationProvider no longer allocates draft/feedback state or assembles session capability projections. useFlowController owns auth/account drafts, cooldown and proof cancellation, while useFeedbackState and useOperationFeedback own feedback allocation, clearing, scoped projection and the existing exclusive operation contract. useSessionController returns identity, candidates and actions directly. No new context, duplicate state, generic provider composer, dependency or external consumer contract. Root retains navigation/history and session-expiry shell coordination. TD-016 remains PARTIAL pending runtime acceptance and remaining cross-subsystem policy review.

## Form foundation checkpoint — TD-017 / TD-018 / TD-019 / TD-020

Retain useFormValidation as the only small controlled-form validation lifecycle. Native value/event ownership stays with features; form.field composes field feedback and server-error clearing without wrapping onChange when no current field error needs clearing. Rules execute once per render in a single pass; no entries/map/fromEntries/values pipeline. Migrate native field bindings in 16 view/component files, including GoogleConnection's duplicated error translation. InputField avoids descriptor collection for fields with no description/error. Normalized factor input remains explicit, and composite/radio group binding remains under review. No new form library, tests or CI. TD-018 CODE (implementation decision); TD-017/019/020 PARTIAL, production runtime acceptance and measurement pending.

## Snapshot-bound mutation checkpoint — TD-004 / TD-005 / TD-006 / TD-024 / TD-027 / TD-030

PersonalWorkspace uses canonical account scope and ready read-attempt admission for create/rename/delete. Delete additionally requires the security read attempt; retry clears local credentials. Notification update and Google linking reject stale reads before global admission. Active session revoke validates targets and rechecks read readiness after deferred service import; confirmation belongs to its rendered list. Account export and history are guarded by mounted route/account scope, including download side effects. Confirmed invalid-session errors continue to reach reconciliation; committed revoke-all reconciliation is retained. Source-only changes; no tests, CI or dependencies added. Requirements remain PARTIAL pending broader audit and manual runtime acceptance.

## HTTP transport and response contracts checkpoint — TD-025 / TD-026

HTTP Core retains one request pipeline. Retry-After now accepts nonnegative integer delay-seconds and standard IMF-fixdate; malformed values do not produce a cooldown. Error responses with unreadable bodies retain retry metadata and request ID; body TypeError is classified as a transport failure, never as confirmed invalid_session. An API path cannot normalize into a health/readiness path. Profile save and email mailbox reauth acknowledgements are validated at the service boundary against profile.go and email_change_reauth.go; canonical profile read after commit remains unchanged. Registration timestamps are parsed once each; the special registration 503 proof recovery path is unchanged. TD-025 OPEN and TD-026 PARTIAL; no tests, CI, dependency, timeout-policy, backend or API changes. Manual runtime acceptance remains pending.

## Selective route loading checkpoint — TD-029

Keep ordinary views directly bound in their existing route groups. Defer MFA enrollment (including QR generator dependency) and shared MFA management through the existing lazyFeature loader. The three route policies declare their deferred view; prepareRoute and report-build consume the same definitions. Regenerate and disable share one loader promise. Protected navigation still waits for confirmed session restore before preparing protected code. MFA enrollment's countdown is active only during setup, not password/recovery/review. No new dependency, test or CI. TD-029 PARTIAL: production manifest, cold/warm browser timing and actual artifact size remain unverified.

## Developer traceability checkpoint — TD-011 / TD-012 / TD-013 / TD-022 / TD-032

User-observed Signup heading was only discoverable through layout internals. All 45 route bindings explicitly declare visual heading owner; SignUpHeading and colocated spacing resolve the same route title as document.title. Development-only heading key and page attributes; ui:trace parses both catalogs and prints route/binding and lexical source candidates. Direct section resource calls replace whole-tree reads across the migrated consumers; JSON-derived JSDoc removes the nonexistent resource-types.js target. ForgotPassword, ResetPassword and ContinueAccount entries own their content; 3 Content files deleted. See [traceability standard](../engineering/FRONTEND_TRACEABILITY.md). CA-31 added as a traceability finding mapped to existing TD (not a new TD count); status PARTIAL pending remaining consumers, semantic locale review, current-tree import verification and runtime acceptance. S1 scoped operation remains next high-priority work. No tests/CI/dependencies or backend changes.

## S00 staged execution policy (not published)

The cumulative [REQ-06 execution ledger](REQ-06-EXECUTION.md) pins the 603-path baseline and owns S00–S09 review coverage and session progress. All 13 REQ, 40 TD, 31 CA and 14 CR map into the ordered queue. No dev branch update before final acceptance and expected-SHA publication. Existing source statuses are unchanged at S00; complete path inventory is not completed semantic audit.
