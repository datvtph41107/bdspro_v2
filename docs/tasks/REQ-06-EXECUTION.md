# REQ-06 — Canonical refactor execution ledger (S00–S09)

State: S02 WIP — view exports complete, stale workspace resources and unused translation hook removed; S01 acceptance remains BLOCKED.

## Working rules

- One cumulative tree/commit chain from pinned baseline; every new checkpoint has the preceding checkpoint as parent. Record SHA, changed/deleted files, remaining work. The dedicated refactor/req-06 branch preserves cumulative checkpoints; advance it only by verified fast-forward. No dev/main ref update, release, deployment, force push or history rewrite before S09. Verify checkpoint availability and branch head before continuing. If lost, recover from an available checkpoint or report the blocker. A moving dev head requires reconciliation/review before publication, never overwrite.
- Work proceeds in order; large coherent batches with atomic caller migration, not mass replacements or unrelated formatting. Urgent P0 correctness/security evidence may interrupt a phase in a bounded, recorded slice; resume order and re-review affected paths. Never silently ignore a finding because its owner belongs to an earlier/later session. Review cross-session edges at both ends.
- No new test files or CI Actions. Evaluate existing/native and third-party libraries on demonstrated contract fit, security, performance, maintenance, migration and lockfile evidence; new dependencies require technical justification and approval. No wholesale TS migration, speculative caching, automatic retry of writes, migration rewriting, or forced layer/package extraction. Existing checks remain read-only references; do not delete/weaken them to hide regressions. Build/type/syntax/manual runtime verification is distinct from writing tests. Record limitations honestly.
- Preserve browser URLs, route IDs at serialization boundaries, API wire contracts, data, cookie/session expiry and revocation, lock order, one-time proof consumption, rate budgets, admission, commit-on-business-rejection and post-commit reconciliation. Backend remains authoritative. Schema changes need actual retained-data evidence and explicit approval; no destructive DB action.
- Prefer named static domain symbols, direct imports/exports, one declaration and one owner, native React/HTML/Go contracts, explicit composition. Keep literals where they are data, protocol/native syntax, parser/map keys or truly local values. Never duplicate all JSON keys into hand-maintained constants; no generic global constants/utility dumping ground. Retain justified dynamic imports, map lookups, generated code and boundaries.
- Prioritize semantic correctness and developer traceability over line count. Any performance claim requires a mechanism and observed evidence (otherwise hypothesis only). Retain an abstraction only when it prevents meaningful repetition or owns an independent responsibility. No new wrapper for one trivial forwarding operation.

## Ordered sessions and gates

| Session | Primary work and exit gate | Requirement mapping |
|---|---|---|
| S00 | Pin full baseline tree; assign every tracked file, consolidate criteria; record scope and exceptions | REQ06-00; CA-29/30 |
| S01 | App, bootstrap, routes, flow/controller composition, navigation/load policies; all 45 auth/workspace IDs to named symbols; layout once per group; preserve public routes, deep links, POP, restart/revision, proof transitions and lazy boundaries; inventory and migrate all route consumers including outside routes/ | TD-004/007/012/013/014/015/016/029; CA-02/14/15/31; CR-01/02/03/10/13 |
| S02 | Explicit view/layout/heading composition, JSON-derived property selector, semantic resource ownership, all 23 Content pairs and component/CSS traceability; inspect every view entry and dependency; delete replaced API/wrappers; preserve focus, feedback order, remount and accessibility | TD-017/022/023/032; CA-10/11/16/17/31; CR-04/05/06 |
| S03 | Shared runtime admission, stale outcomes and reconciliation, snapshot/read lifecycle, session storage and monitoring, operation constants, native form/field/error/OTP-MFA contracts; all consumers migrated; no parallel implementation | TD-001–007/017–021/023/024/027/030; CA-01–09/11; CR-07/08/10 |
| S04 | HTTP transport, configuration, domain service signatures, local endpoint definitions, response/error decoders, explicit input/output and abort/timeout; every service consumer migrated; special registration 503 proof preserved | TD-025/026/027; CA-12/13; CR-09 |
| S05 | Complete frontend import/export and symbol graph, naming/formatting/JSDoc, CSS and locale usage, assets, motion, context and render/request cost, chunk graph, genuine dependency lockfile; review every remaining module and eliminate legacy/dead code; no speculative optimizations | TD-009/010/011/012/015/016/028/029/030/031/032/039; CA-14–19/31; CR-02/06/10/13/14 |
| S06 | All hand-written Go, module/config and backend resources: named domain definitions, password policy, admission, transactions, lock/rejection/cleanup outcomes, handler/service responsibility and signatures; preserve wire, stored hashes, sessions, proofs and permissions | TD-033–036; CA-20–25; CR-11/12 |
| S07 | Every migration, SQL query, generated SQLC output, checks, scripts and deploy/config: actual schema/dirty/retained-data gates, typed query mapping decision, lock ordering, EXPLAIN only with representative DB, build and deployment artifact evidence | TD-008/035/037/038/040; CA-22/26–28; CR-12/14 |
| S08 | Re-inventory final tree; compare every path/blob against baseline; review all cross-session callers, unchanged files, additions, deletions, docs, existing checks, assets, generated provenance; reconcile all 13 REQ/40 TD/31 CA/14 CR; compile/build/manual verification where available; no unresolved mandatory findings or unreviewed paths | REQ06-00–12; TD-001–040; CA-01–31; CR-01–14 |
| S09 | Verify current dev, reconcile any upstream edits and repeat affected gates; verify all completion evidence; publish one reviewed cumulative history by non-force ref update with expected baseline/current SHA; verify remote head | TD-040; CR-14 |

## CR acceptance criteria (canonical design targets)

| ID | Criterion | Required evidence |
|---|---|---|
| CR-01 | Named route identity | All application/business route callers inventoried; zero unexplained raw route IDs outside data boundary |
| CR-02 | Static dependency | Direct component/function refs; all intentional dynamic imports and lookup boundaries listed; no unresolved imports |
| CR-03 | Single definition | Each route ID/policy and layout group defined once; registries derived; no duplicate semantic definitions |
| CR-04 | View ownership | Heading/form/feedback/CSS discoverable from view and route; every retained Content wrapper justified |
| CR-05 | Resource access | One typed property-selector contract; catalog type derived from JSON; all callers migrated |
| CR-06 | Resource semantics | Both locale trees/key placeholders aligned; repeated text reviewed by meaning; unused keys removed only with evidence |
| CR-07 | Component/form | Native props, field identity binding, validation lifecycle and explicit OTP versus MFA ownership |
| CR-08 | Operation | Named outcomes; one equivalent scoped admission/error policy; committed server reconciliation preserved |
| CR-09 | Services | Consistent domain signatures, endpoint owner, decoded wire result, no old caller or parallel API |
| CR-10 | State/lifecycle | Minimal ownership, guard/read/cancellation/cleanup, no unnecessary timers/effects/subscriptions; evidence for performance |
| CR-11 | Go definitions | Named domain constants, standard http constants, stable password policy, signature and admission owner |
| CR-12 | Database | Transaction semantics, query ownership, generated provenance, schema/retained data/lock evidence |
| CR-13 | Developer IDE | F12/reference/rename supported by static symbols and typed contract where feasible; no unsupported TS claims |
| CR-14 | Closure | 100% final tracked paths accounted for, 100% hand-written implementation and affected callers semantically reviewed, no orphaned mandatory findings, build/manual acceptance evidenced or publication blocked |

## Mandatory critique for each file/symbol

1. Purpose: what requirement or invariant does it implement? Who owns it? Is this responsibility duplicated?
2. Reachability: exact caller/callee/import/export paths; dynamic data/route references; IDE search token; what happens if removed?
3. Contract: names, props, parameters, values, error outcomes, native semantics, type information, data ownership; where are definitions repeated or magic?
4. Lifecycle: mount, route/account/proof revision, cancellation, timeout, concurrency, locks, resource release, transaction/commit/rollback, invalidation.
5. Correctness/security: server authority, validation, auth, privilege, secrets, failure/partial success, stale continuation, recovery, data and protocol compatibility.
6. Simplicity: compare keep vs merge vs remove vs existing native mechanism; do not create a wrapper/constant/module just to hide code.
7. Cost: render, allocation, request, I/O, startup/chunk, SQL plan/index and operational complexity. Distinguish measured vs inferred.
8. Impact: exact dependents, UI, data, schema, wire, deployment, docs; state which behavior must remain; identify migration order and rollback.
9. Decision: retain with reason, modify with evidence, merge/delete with consumer migration, generated/vendor/assets with provenance. No review by filename alone.
10. Verification: before/after code; source diff, actual references and removal count; compiler/build/manual evidence where relevant; unresolved blockers and next dependency.

## Coverage protocol (100% is a gate, not a current claim)

Each baseline path below is initially INVENTORIED only. Update its row at review with decision and evidence (symbol/function inventory or resource/provenance/compatibility record). Use REVIEWED_KEEP / REVIEWED_CHANGED / REVIEWED_REMOVED / REVIEWED_GENERATED / REVIEWED_ASSET / REVIEWED_EXISTING_CHECK; BLOCKED never counts as reviewed. Review every hand-written implementation symbol and affected callers; for JSON/CSS/SQL inspect key/selector/query consumers; generated output is reviewed by generator/input parity, not manual rewriting; assets by purpose and references; existing checks by expectation/compatibility. Read-only does not mean skipped. A new path must be added with origin and reviewed; modified blob invalidates any prior review of that file and affected dependents. Reconcile path set AND blob SHA against final tree in S08; include removals and new paths, including this ledger. No unknown or unexplained exclusions. 100% review coverage is not a guarantee of zero defects.

Coverage denominators: baseline paths = 603; final paths = actual final Git tree, not assumed equal. Track distinct file-level semantic decisions and symbol/consumer evidence, not count of tool fetches. Count only real evidence. No binary archive is required for this Git-object workflow, but local runtime/build/database may remain inaccessible; if required evidence cannot be obtained, mark BLOCKED and do not publish.

| Primary review phase | Baseline paths assigned | Newly reviewed in S00 | Outstanding |
|---|---:|---:|---:|
| S01 | 34 | 0 | 34 |
| S02 | 165 | 0 | 165 |
| S03 | 80 | 0 | 80 |
| S04 | 21 | 0 | 21 |
| S05 | 24 | 0 | 24 |
| S06 | 46 | 0 | 46 |
| S07 | 132 | 0 | 132 |
| S08 | 101 | 0 | 101 |

The primary phase is an inventory assignment, not an exclusive ownership boundary. S01 changes can touch S02/S03/S04 consumers; later phases must revisit affected files. S08 reviews all cross-edges and final hashes.

## Session record format

For each session/checkpoint append: base SHA/tree, requirement IDs, exact path and symbol/consumer inventory, before/target/after contract, rationale and rejected alternatives, code added/modified/deleted (including legacy references), preserved invariants, measured/inferred performance effects, verification commands/results (or blockers), remaining work and next session. State CODE only after all equivalent old implementations in that slice are eliminated or justified. PASS requires acceptance evidence; BLOCKED cannot be counted as closed. A documented no-change decision is valid if substantiated, not an excuse for skipping.

## Execution history

- S00: pinned 603-path inventory and session plan; no runtime code refactor, no tests/build performed, no dev update. All path rows are INVENTORIED; earlier audit findings retained as input. Next S01. The new ledger and master tracker update are planning changes, to be reviewed in S08.

## Baseline file register

Each row records original blob SHA prefix, primary phase, category and review status. Full SHA is retrievable from the pinned tree. Append evidence/decision as review proceeds; do not mark complete merely because assigned.

### S01 (34 paths)

| Path | Baseline blob | Kind | Review / evidence |
|---|---|---|---|
| `frontend/src/App.jsx` | `0892cd0de40e` | SOURCE | REVIEWED_CHANGED — startupNotice/App: main lazy entry → one mount-local createStore → Redux Provider/BrowserRouter/ApplicationProvider/AppRoutes. Named startup fields only; no persistent Redux or proof tokens. Keep public entry isolated; S03/S05 verify store/session cross-edges. Checkpoint 18; final cross-edge/build revalidation pending. |
| `frontend/src/app/actions/account-actions.js` | `8b41f59a47b0` | SOURCE | REVIEWED_KEEP — submitMailboxProof/submitEmailAuthorization/submitEmailChange/submitEmailVerification → hooks/useEmailChange.js; submitPasswordChange → ChangePassword; submitProfile → Profile; submitAccountDeletion → DeleteAccount. Keep request sequencing, password/identity checks, canonical profile read and post-await guard; S03/S04 revisit service boundary and mutation outcomes. Checkpoint 17; global graph/build revalidation pending. |
| `frontend/src/app/actions/auth-actions.js` | `d0d884849824` | SOURCE | REVIEWED_KEEP — submitRegistration → AuthenticationProvider; submitLogin/submitMFA → usePrimaryLogin; submitPasswordReset → usePasswordRecovery. Keep MFA browser token/deadline guards, lazy service import and password validation; S03/S04 revisit operation contracts and registration 503. Checkpoint 17; global graph/build revalidation pending. |
| `frontend/src/app/actions/security-actions.js` | `a54da08a1dfc` | SOURCE | REVIEWED_KEEP — submitGoogleLink/submitGoogleUnlink → useGoogleConnection. Keep callback proof/step-up mapping and reauthentication-before-mutation guard; S03/S04 revisit service contract. Checkpoint 17; global graph/build revalidation pending. |
| `frontend/src/app/ApplicationProvider.jsx` | `0cd3e6883fcd` | SOURCE | REVIEWED_CHANGED — Composition owner: App passes children; useRouteNavigation, verification instance, useSessionController/useOperationFeedback, chooser redirect, onBack, navigate and backToAccount, layout/expired-dialog gating. Four command/lifecycle contexts replace ten baseline contexts; shared state in existing Redux slices. backToAccount now reads current matching profile rather than captured render. Preserve ordinary vs proof-preserving transitions, busy POP guard, startup loading and expiry feedback. Cross-edge admission and session/UI review S02/S03/S05. Checkpoint 20; final cross-edge/build revalidation pending. |
| `frontend/src/app/bootstrap.js` | `aefc9b06a2b6` | SOURCE | REVIEWED_CHANGED — bootstrap(proofs): main is sole documented caller; remove fallback consumeAuthProofs to enforce single URL reader. Keep discardLegacy, selection reset, requested route/team and injected readSession/readProfile/sendActivity; resolveInitialPage controls startup. Recheck S03/S04 service/runtime edges. Checkpoint 18; final cross-edge/build revalidation pending. |
| `frontend/src/app/context.js` | `8510adac2353` | SOURCE | REVIEWED_CHANGED — Two executable command contexts remain (useSessionActions/useOperation); state readers moved to Redux, useNavigation to routes/context.js, verification to authentication/verification.js. Checkpoints 04–10, 15–16 consumer migration; preserve render-scoped commands and synchronous admission; S03/S05 re-review consumers and subscriptions. Checkpoint 19; final cross-edge/build revalidation pending. |
| `frontend/src/app/flows/context.js` | `5905d8bc2757` | SOURCE | REVIEWED_REMOVED — Four context/hook pairs migrated to authentication/context.js (useAuthentication/usePasswordReset/useEmailVerification/useGoogleAccount), no aliases; explicit provider owners, scoped named imports in checkpoints 15–16; preserve lazy declaration-only module. Checkpoint 19; final cross-edge/build revalidation pending. |
| `frontend/src/app/flows/EmailFlow.jsx` | `d4d88b6a4a11` | SOURCE | REVIEWED_REMOVED — EmailChangeProvider uses useEmailChange and exposes emailChangeLink/emailChangeAuthorization/changeEmail; initial proof, mailbox/verification transitions, server reconciliation preserved; draft and deadline owned by Redux, cleanup registered. ChangeEmail/MailboxChangeEmail/EmailSent consumers; S03/S04 proof/action and transport review. Checkpoint 19; final cross-edge/build revalidation pending. |
| `frontend/src/app/flows/GoogleFlow.jsx` | `84673a138ba3` | SOURCE | REVIEWED_REMOVED — GoogleAccountProvider: useGoogleConnection start/change, link-only startup, invalid primary-login guard, account transition, signInMethodChanged reconciliation; AuthorizedApps/GoogleConnection consumers. S03/S04 callback and mutation scope review. Checkpoint 19; final cross-edge/build revalidation pending. |
| `frontend/src/app/flows/lifecycle.js` | `b510936f9d43` | SOURCE | REVIEWED_REMOVED — verification.js encapsulates createVerification/readStartup/register/clear and useVerificationCleanup; compared baseline register/unregister and startup consumption. Preserve latest cleanup callback and synchronous clear before proof replacement; hook-specific unmount revisions retained. App/layout/provider owners; S03 runtime re-review. Checkpoint 19; final cross-edge/build revalidation pending. |
| `frontend/src/app/flows/LoginFlow.jsx` | `0c38c604c006` | SOURCE | REVIEWED_REMOVED — AuthenticationProvider: signInWithPassword/verifyFactor/MFA, registration submit/check/link/resend, register and startGoogle, local clock; usePrimaryLogin/useRegistration/useGoogleConnection; SignIn/SignUp/MFALogin/RegistrationCode/RegistrationLink consumers. Preserve 503 proof handoff and MFA issue after cleanup; guard stale expiry effect (checkpoint 19). S03/S04 operation/proof/service review. Checkpoint 19; final cross-edge/build revalidation pending. |
| `frontend/src/app/flows/RecoveryFlow.jsx` | `cff5feda7eb4` | SOURCE | REVIEWED_REMOVED — PasswordResetProvider: usePasswordRecovery validation/retry/request/resend/reset, onSent commitRoute, onPasswordReset reconciliation; ForgotPassword/RecoverySent/ResetPassword consumers; Redux email/deadline and verification cleanup; S03/S04 recovery proof review. Checkpoint 19; final cross-edge/build revalidation pending. |
| `frontend/src/app/initial-page.js` | `586e06af4ae1` | SOURCE | REVIEWED_CHANGED — resolveInitialPage: bootstrap and initial-page existing check; normalized named IDs back to literals and compared function body with baseline exactly. Preserve precedence, candidate fallback and protected startup loading. Checkpoint 18; final cross-edge/build revalidation pending. |
| `frontend/src/app/useFlowController.js` | `6e5ecab9c89e` | SOURCE | REVIEWED_REMOVED — Draft ownership moved to authentication.slice.js initialAuthentication/setEmail/setStaySignedIn/setNewEmail/startCooldown/clearCountdown/clearVerificationDraft/resetNavigationDraft; createVerification owns startup/cancel. App initializes safe fields; navigation resets preferences, commitRoute preserves them. No proof/callback in Redux. S03/S05 clock and state consumers re-review. Checkpoint 19; final cross-edge/build revalidation pending. |
| `frontend/src/app/useOperationFeedback.js` | `a8fdefddef6c` | SOURCE | REVIEWED_CHANGED — useFeedbackState removed; startupNotice in App and operation slice own notices/failure/field scope; useOperationFeedback captures account/page/revision/intent via useAction. Invalid sessions reconcile originating record even when stale; normal errors/cooldown/field mapping use current scope, primary timeout routes to signInTimeout; preserve Google-link exception. Reviewed baseline/current handler and operation slice; useAction/useRouteAction and service error mapping require S03/S04 re-review. Checkpoint 20; final cross-edge/build revalidation pending. |
| `frontend/src/app/useSessionController.js` | `402e845bf919` | SOURCE | REVIEWED_CHANGED — Read baseline/current command inventory and useSessionRuntime. onSelect/onExpire/onRestore coordinate verification, startup target and session confirmation; acceptSession/continueSession/retryCandidateCheck/choose handle server snapshots; openAccountChooser/addAccount/logout/revokeAction and afterMFADisabled/signInMethodChanged/onPasswordReset/onPasswordChanged/onAccountDeleted/onEmailChanged/onProfileSaved reconcile committed outcomes. App, layouts, auth providers, Profile, ChangePassword, DeleteAccount, ActiveSessions, MFA consumers inspected. Keep render-scoped commands and independent session runtime; do not remove pre-selection cleanup without lifecycle evidence. Full command/admission/mutation consumer graph S03/S04. Checkpoint 20; final cross-edge/build revalidation pending. |
| `frontend/src/main.jsx` | `8595e343cec1` | SOURCE | REVIEWED_CHANGED — index.html → start/createRoot: matchPublicRoute, synchronous consumeAuthProofs, preferences/language, lazy App or public entry, bootstrap/prepareInitialRoute, RuntimeBoundary and fail-closed message. Moved import paths; keep existing startup order and one proof reader. Checkpoint 18; final cross-edge/build revalidation pending. |
| `frontend/src/routes/auth.policy.js` | `09980ade4dac` | SOURCE | REVIEWED_REMOVED — Canonical routePublic and private onboarding in config; checkpoint 18 exact baseline ID/path/access/layout/component mapping. Provider membership to authentication/providers.js; compact/frame/signup to AuthLayout/presentation.js; copyFrom to PageFrame/copy.js; inspectCandidates to useSessionRuntime; proof-preserving membership to useSessionController; activity derived from Session access. Re-read actual relocated definitions; presentation/runtime parity S02/S03/S08. Checkpoint 20; final cross-edge/build revalidation pending. |
| `frontend/src/routes/auth.routes.jsx` | `c7fa08c0de95` | SOURCE | REVIEWED_REMOVED — 21 baseline auth bindings migrated to public.routes.jsx (20) plus private onboarding (1). Baseline comparison 45/45 component/layout parity including MFA symbolic aliases; remove heading responsibility from route; S02 verifies heading/feedback UI. Checkpoint 18; final cross-edge/build revalidation pending. |
| `frontend/src/routes/compose.jsx` | `0dae893d91c0` | SOURCE | REVIEWED_CHANGED — createRoutes validates collection membership/ID/path/component, groups direct layout refs and constructs guest/session guards; RouteRenderer calls useRoutes with explicit in-memory render path. public/private modules are callers. Baseline group/heading compiler removed; checkpoint 16 guards and 45 bindings reviewed. Layout lifetime and onboarding boundary need browser verification; no assertion of runtime equivalence. Checkpoint 20; final cross-edge/build revalidation pending. |
| `frontend/src/routes/FlowBoundary.jsx` | `0ae521ce3dc6` | SOURCE | REVIEWED_REMOVED — AuthLayout/WorkspaceLayout select providerForPage outside keyed RuntimeBoundary; keep provider identity across steps, reset workspace by session key. Compared baseline FlowBoundary; no extra heading metadata; S02/S03 runtime remount and proof lifecycle review. Checkpoint 19; final cross-edge/build revalidation pending. |
| `frontend/src/routes/flows.js` | `752b9af5ac03` | SOURCE | REVIEWED_REMOVED — authentication/providers.js names four lazy entries and selects by route ID, shared by layouts and prepareRoute/report-build. No duplicate flowFeatures registry; compare membership with baseline policy; S05 verify chunk graph. Checkpoint 19; final cross-edge/build revalidation pending. |
| `frontend/src/routes/index.jsx` | `e570bbac544d` | SOURCE | REVIEWED_CHANGED — AppRoutes: App → useNavigation(viewPage) → routeModuleForPage → selected lazy collection. Unknown route returns null. No second route group registry; keep render component selection. Checkpoint 18; final cross-edge/build revalidation pending. |
| `frontend/src/routes/lazy-feature.js` | `17207cc3cd0f` | SOURCE | REVIEWED_REMOVED — Moved byte-identical lazyFeature to app/lazy-feature.js; main, routes/load.js, provider map share lazy promise and surface rejected imports through RuntimeBoundary. No automatic retry of mutation. Checkpoint 18; final cross-edge/build revalidation pending. |
| `frontend/src/routes/load.js` | `3bfd9e0d9d03` | SOURCE | REVIEWED_CHANGED — routeModuleForPage/deferredModuleForPage/prepareRoute/prepareInitialRoute and four named module entries; main, AppRoutes, private route bindings, ApplicationProvider, session restore, report-build, trace-ui. Preserve shared lazy promises, initial loading and selective MFA chunks; final build graph S05. Checkpoint 18; final cross-edge/build revalidation pending. |
| `frontend/src/routes/location.js` | `0bae7f998702` | SOURCE | REVIEWED_CHANGED — readRoute uses matchRoutes over durable paths and aliases, validates bounded teamId; pagePath/renderPath share resolvePath/generatePath; bootstrap/navigation/RouteRenderer/TeamProfile links. Retain readPage/protectedPages compatibility pending exhaustive symbol audit, not additional matching engine; S05 assess unused exports, S08 deep links/POP. Checkpoint 20; final cross-edge/build revalidation pending. |
| `frontend/src/routes/pages.js` | `668f3b4fa64f` | SOURCE | REVIEWED_CHANGED — Derived pages/workspacePages/activityPages/pagePaths/protectedPages, canRenderWorkspace/isActivityPage, durableRoutes/aliases/routePath/routeCollection. Bootstrap/App/session runtime/loader/compiler/navigation, PageFrame and scripts use derived metadata; simplePages re-export for existing routes check, not separate definition. Preserve two legacy aliases and /_flow/ render path; S05 exhaustive remaining export consumers. Checkpoint 20; final cross-edge/build revalidation pending. |
| `frontend/src/routes/public.routes.js` | `91c266fa64b7` | SOURCE | REVIEWED_REMOVED — Replaced by public-entry.js; normalized baseline/current source equality confirmed. publicEntries/matchPublicRoute/publicProfileHref consumers main, Profile and report-build. Keep isolated public entry, username check and encoded path. Checkpoint 18; final cross-edge/build revalidation pending. |
| `frontend/src/routes/route-groups.js` | `02c7a5dffba6` | SOURCE | REVIEWED_REMOVED — routeGroups/deferredViews and secondary loader registries folded into load.js named entries; AppRoutes/private route bindings/preload/report-build/trace-ui use common module definitions. Preserve MFA targets; collection now access-based instead of layout-based, onboarding still AuthLayout. Checkpoint 18; final cross-edge/build revalidation pending. |
| `frontend/src/routes/useNavigation.js` | `ee987acacdce` | SOURCE | REVIEWED_REMOVED — useRouteNavigation + navigation.slice.js replace React state and mutable mirrors. Same commit logic (validate ID/team, prepare, revision on change/restart, browser navigate only when needed), initial loading deep link and POP handler. Live accessors read Redux; browser history remains React Router. App owns onBack and ordinary cleanup; proof transitions use commitRoute. Cross-edge async and browser checks S03/S08. Checkpoint 20; final cross-edge/build revalidation pending. |
| `frontend/src/routes/useRouteAction.js` | `cb4ca8a44dd8` | SOURCE | REVIEWED_REMOVED — Moved byte-equivalent useRouteAction to hooks; uses useAccountScope, useOperation, staleOperation and isSessionInvalid. Profile/ChangePassword/DeleteAccount direct callers inspected; preserve stale admission and invalid-session forwarding, no server rollback. Full consumer/operation graph S03/S05. Checkpoint 20; final cross-edge/build revalidation pending. |
| `frontend/src/routes/workspace.policy.js` | `40c97b2ecfd9` | SOURCE | REVIEWED_REMOVED — Canonical private config, step-up membership to useStepUp, nav/chrome presentation to WorkspaceLayoutContent, MFA deferred imports to load.js, activity to Session access, Google/email provider membership to providers.js. Baseline checkpoint 18 parity; current team settings/full/team sidebar selection reviewed. Disabled api-keys placeholder is not a registered route; S02 review presentation. Keep independent service/authorization checks. Checkpoint 20; final cross-edge/build revalidation pending. |
| `frontend/src/routes/workspace.routes.jsx` | `2b7b7a9d12a8` | SOURCE | REVIEWED_REMOVED — 24 baseline workspace bindings moved to private.routes.jsx; exact component/layout parity for all 45 together; no old heading or viewFeatures registry. S02 reviews visual and feature consumer behavior. Checkpoint 18; final cross-edge/build revalidation pending. |

### S02 (165 paths)

| Path | Baseline blob | Kind | Review / evidence |
|---|---|---|---|
| `frontend/resources/lang/en.json` | `4173b97f84ce` | SOURCE_OR_RESOURCE | INVENTORIED |
| `frontend/resources/lang/vi.json` | `94538084a6d0` | SOURCE_OR_RESOURCE | INVENTORIED |
| `frontend/src/core/i18n/date.js` | `00e5714a8b64` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Intl.DateTimeFormat cache keyed by locale/kind/timezone; invalid timestamps yield empty display; preferences supply resolved timezone, useDateFormatter now subscribes only to timezone. Keep existing date-only/timezone semantics; no new date dependency or speculative cache. |
| `frontend/src/core/i18n/format.js` | `be7b5a0f0e38` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Named placeholder interpolation checks own supplied keys; returns text, no HTML rendering. Keep dynamic values and message descriptor compatibility. |
| `frontend/src/core/i18n/index.js` | `1f8b1f22509c` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Remove unused useTranslation public export and implementation; retain useResources single typed UI access and translate/message descriptor functions, supported locale/language/date contracts. Pinned frontend source and tool lexical scan found no other useTranslation reference. Full symbol graph remains S05. |
| `frontend/src/core/i18n/locale.js` | `54a0bef234c7` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Supported en/vi modes, browser language detection, guarded storage reads/writes, separate system preference; current store owns actual async application. |
| `frontend/src/core/i18n/message.js` | `95aa1d2d4616` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Keep serializable descriptor key/values/status, recognized error keys through own-property lookup and generic fallback, request timeout status exception. Dynamic protocol-derived keys are not replaced with static UI selectors. Recheck all action/decoder callers S03/S04. |
| `frontend/src/core/i18n/react.js` | `13385547881d` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Single useResources(selector) signature; typed readonly JSON-derived input, stable branch/leaf snapshot contract with useSyncExternalStore; remove string namespace/section overload. Keep useLocale for full snapshot, timezone selector and language preference. Audit remaining useTranslation export in S05.; S02.11 re-read affected symbol/consumer, removed stale resource or unused hook, no additional coverage credit. |
| `frontend/src/core/i18n/resource-types.d.ts` | `0fafd4464f19` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Canonical readonly type derived directly from English JSON; store and React selector reference this type instead of duplicate mutable typeof english/locale snapshot cast. IDE inference intended; checkJs remains disabled, compiler/IDE verification pending. |
| `frontend/src/core/i18n/resource.js` | `b3cd53d92509` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Canonical compile visits English own keys, rejects unsafe keys and non-string/non-branch leaves, null-prototype branches/messages, immutable tree and translation fallback. Existing flattenResource is tooling/test contract; no duplicated catalog strings. |
| `frontend/src/core/i18n/store.js` | `92079a57166b` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Type the compiled resource snapshot at the compiler boundary from resource-types, preserve frozen snapshots, lazy Vietnamese cache, generation-based language switching, storage/system events and dynamic translate. |
| `frontend/src/layouts/AuthLayout/AuthLayout.jsx` | `fb97cd96cf39` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Auth shell, responsive showcase and provider/route composition co-located; local AuthFooter owns readiness, preserves always-mounted footer and optional lazy showcase; same route identity/Provider placement and markup.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/layouts/AuthLayout/AuthLayout.module.css` | `c5c04843e2d0` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Auth shell, brand, footer, dynamic readiness class and responsive signup slot tied to AuthLayout; CSS controls slot visibility before lazy feature mount, no duplicate breakpoint. |
| `frontend/src/layouts/AuthLayout/AuthLayoutContent.jsx` | `5f9562c8a2ab` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Shell moved into AuthLayout; health and showcase keep independent local component lifetimes; no separate generic Content API. |
| `frontend/src/layouts/AuthLayout/index.js` | `d59fe6733544` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default export used by public/private route bindings; no legacy Content export. |
| `frontend/src/layouts/AuthLayout/ProductShowcase/index.js` | `161d68a6551a` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct lazy entry consumed by AuthLayout ShowcaseSlot; presentation-only module boundary. |
| `frontend/src/layouts/AuthLayout/ProductShowcase/ProductShowcase.jsx` | `35e96727854a` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Explicit stop/start rotation button before stage with localized action name; manual selection retained and live region follows autoplay intent; scene catalog, decorative SVG, caption inspection and lazy presentation scope preserved. |
| `frontend/src/layouts/AuthLayout/ProductShowcase/ProductShowcase.module.css` | `94c8e13043ef` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Add local rotation control spacing; existing data-motion static state disables transitions/keyframes and shows completed scene; paused CSS keyframes and reduced-motion fallback retained. |
| `frontend/src/layouts/AuthLayout/ProductShowcase/useSceneController.js` | `8339c3ec803d` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Separate support/reduced-motion capability from explicit stopped intent; WAAPI single progress clock, stop clears finish handler and pauses before state commit, effect cleanup cancels; manual selection works static, restarting creates fresh interval. Observer-supported initial visibility false until observed; retain visibility/reduced motion listeners and cleanup. |
| `frontend/src/layouts/PageFrame/index.js` | `ec80135c2a77` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Default frame and two named presentation exports; keep existing public contract used by layouts and views. |
| `frontend/src/layouts/PageFrame/PageFrame.jsx` | `4dfec6a87128` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Keep focus/title effects, route resource alias and compact/onboarding frame; PageFeedback reads only notice/failure/connection/boolean selection instead of subscribing to field errors, expired state and profile. Resource graph and runtime still pending.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/layouts/PageFrame/PageFrame.module.css` | `f0a588691299` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Classes map to PageFrame compact/standard/onboarding/workspace branches and heading tokens; mobile padding and scoped global Button styling retained. |
| `frontend/src/layouts/WorkspaceLayout/context.js` | `62e98a2a486c` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Workspace-local current/route team state shared with TeamPage under keyed selected-account provider; no global Redux mirror; S03 re-review async edges. |
| `frontend/src/layouts/WorkspaceLayout/index.js` | `9a79e56281fe` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct layout export for private route bindings. |
| `frontend/src/layouts/WorkspaceLayout/WorkspaceLayout.jsx` | `efd681a8e247` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — SelectedWorkspace owns shell and team labels, local WorkspaceHeader owns search/menu/listener state; same selection and route keys, Provider placement, visible team label and navigation presentation.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/layouts/WorkspaceLayout/WorkspaceLayout.module.css` | `8d7cc547bfbf` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Header/menu/search/sidebar/team chrome classes and responsive breakpoints traced to WorkspaceLayout; keep scoped control token derivation and overflow guards, no layout redesign. |
| `frontend/src/layouts/WorkspaceLayout/WorkspaceLayoutContent.jsx` | `84a39b3aebab` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Shell merged with SelectedWorkspace; header extracted locally for independent interactive state, no generic Content API. |
| `frontend/src/views/account/AccountData/AccountData.jsx` | `11f9274135e6` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Export identity match, mounted/current checks, invalid-session propagation, local Blob download, scoped security history; no cached raw export. S03 review admission/response lifecycle. |
| `frontend/src/views/account/AccountData/index.js` | `0d4777498ee5` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of AccountData.jsx, actual consumer AccountDataDialog (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/account/AccountDataDialog/AccountDataDialog.jsx` | `9488c0985d47` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Independently mounted lazy modal for account export; keeps native Dialog focus, close controls, scoped AccountData; no unnecessary merge into eager AccountSettings. |
| `frontend/src/views/account/AccountDataDialog/AccountDataDialog.module.css` | `b03d7013e230` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — All exportDialog/dialogHeader classes used; local dialog size and spacing. |
| `frontend/src/views/account/AccountDataDialog/index.js` | `2f65fec08ea9` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of AccountDataDialog.jsx, actual consumer AccountSettings (React.lazy); keep folder entry and no wrapper execution. |
| `frontend/src/views/account/AccountSettings/AccountSettings.jsx` | `616b7c23d57d` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Own keyed AccountSettingsPanel in same file; preserve email identity reset, scope, reads, mutations, lazy export dialog and draft actions. S02 checkpoint 04; final cross-edge/build revalidation pending.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/account/AccountSettings/AccountSettings.module.css` | `05afde6091d3` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — All settings/email/info classes mapped to current AccountSettings; button global hook intentional. |
| `frontend/src/views/account/AccountSettings/AccountSettingsContent.jsx` | `281513197c13` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Implementation in AccountSettings.jsx local keyed panel; remove 13 forwarded props without eliminating email-dependent boundary. S02 checkpoint 04; final cross-edge/build revalidation pending. |
| `frontend/src/views/account/AccountSettings/index.js` | `dee5ac6bdcc1` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of AccountSettings.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/account/ChangeEmail/ChangeEmail.jsx` | `7e72045a2e1f` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Private routes retain step-up and server field feedback; direct shared ChangeEmailForm, no shared-state forwarding. S02 checkpoint 04; final cross-edge/build revalidation pending. |
| `frontend/src/views/account/ChangeEmail/ChangeEmailContent.jsx` | `4fecc0990471` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Replaced by ChangeEmailForm.jsx, genuine reusable form; common session/page/busy/draft/navigation read locally; explicit proof and callback props retained. S02 checkpoint 04; final cross-edge/build revalidation pending. |
| `frontend/src/views/account/ChangeEmail/index.js` | `12fa619ca7e6` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Keep default route export only; mailbox directly imports actual shared form, remove obsolete Content named re-export. S02 checkpoint 04; final cross-edge/build revalidation pending. |
| `frontend/src/views/account/ChangePassword/ChangePassword.jsx` | `0fd84fdce241` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Password form owns draft/validation/submit and step-up guard; keep changePassword request sequencing, finally clearing credentials and form reset; dispatch auth email only on forgot. S02 checkpoint 02; final cross-edge/build revalidation pending.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/account/ChangePassword/ChangePasswordContent.jsx` | `e2a1fa0cffbd` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Seven forwarded props eliminated; redundant selection key subsumed by WorkspaceLayout keyed RuntimeBoundary. S02 checkpoint 02; final cross-edge/build revalidation pending. |
| `frontend/src/views/account/ChangePassword/index.js` | `27a83e9cc07c` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of ChangePassword.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/account/components/ProfileCover/index.js` | `600e5a436f67` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of ProfileCover.jsx, actual consumer Profile and PublicProfile (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/account/components/ProfileCover/ProfileCover.jsx` | `3b7ca608d293` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Localized avatar label, explicit group/image semantics, Unicode code-point initial; preserve public/private shared cover and CSS. |
| `frontend/src/views/account/components/ProfileCover/ProfileCover.module.css` | `d51eb8f6d0c9` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Shared cover/avatar styles and static inline SVG pattern; no network resource. |
| `frontend/src/views/account/DeleteAccount/DeleteAccount.jsx` | `e4c93af66fcd` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Confirmation/password form, deletion action and step-up in one View; preserve hasPassword/confirmed validation, credential cleanup, workspaces and set-password navigation. S02 checkpoint 02; final cross-edge/build revalidation pending.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/account/DeleteAccount/DeleteAccountContent.jsx` | `bd9a3905de53` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Eight forwarded props eliminated; redundant selection key subsumed by WorkspaceLayout; auth email action explicitly aliased from local confirmation email setter. S02 checkpoint 02; final cross-edge/build revalidation pending. |
| `frontend/src/views/account/DeleteAccount/index.js` | `b3414ee6ad43` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of DeleteAccount.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/account/EmailMailboxSent/EmailMailboxSent.jsx` | `4528be6f2ae8` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Security link copy under account.EmailVerification, same original-session instructions and return-to-account action. |
| `frontend/src/views/account/EmailMailboxSent/index.js` | `e592abadd074` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of EmailMailboxSent.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/account/EmailSent/EmailSent.jsx` | `dcd324e99a97` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Account email confirmation copy moved from App to account.EmailVerification; same text, countdown, selected-session check and route actions. Direct cooldown selector; preserve independent private flow. |
| `frontend/src/views/account/EmailSent/index.js` | `a3f687244057` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of EmailSent.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/account/MailboxChangeEmail/index.js` | `124141e1b2c8` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of MailboxChangeEmail.jsx, actual consumer routes/public.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/account/MailboxChangeEmail/MailboxChangeEmail.jsx` | `d64e23bef022` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Public routes pass email proof and callback directly to shared form; no private step-up hook or server field feedback added. S02 checkpoint 04; final cross-edge/build revalidation pending. |
| `frontend/src/views/account/MailboxEmailSent/index.js` | `9f794baadbd6` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of MailboxEmailSent.jsx, actual consumer routes/public.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/account/MailboxEmailSent/MailboxEmailSent.jsx` | `d97fd1930f47` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Share account.EmailVerification catalog with private confirmation, keep independent public chooser navigation and email-only Redux subscription; no private route/provider import. |
| `frontend/src/views/account/Notifications/index.js` | `24af17ed4ac5` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of Notifications.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/account/Notifications/Notifications.jsx` | `5ae9a79a9a34` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Own scoped read and mutation in view; useAccountScope fields directly; preserve accept/refresh/invalid-session guards and integration cards as local components. S02 checkpoint 02; final cross-edge/build revalidation pending. |
| `frontend/src/views/account/Notifications/Notifications.module.css` | `934fff0fa7a6` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Scoped integration cards, settings/table and focus styles match JSX; horizontal overflow and mobile card layout retained. |
| `frontend/src/views/account/Notifications/NotificationsContent.jsx` | `ea5ce763d764` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Six forwarded props eliminated; existing WorkspaceLayout boundary subsumes selection key; useMountedRef and useScopedRead layout effects now in same component with scope hook declared first. S02 checkpoint 02; final cross-edge/build revalidation pending. |
| `frontend/src/views/account/Profile/index.js` | `052f3bd47584` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of Profile.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/account/Profile/Profile.jsx` | `62adeb076db7` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — One view for profile and onboarding; keep conditional form, occupation, canonical response, public URL, input validation and CSS. Heading and feedback common to both branches. S02 checkpoint 02; final cross-edge/build revalidation pending.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/account/Profile/Profile.module.css` | `6504133c07a0` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Profile form, toolbar, occupation and choice styles traced to current JSX; mobile fallback retained. |
| `frontend/src/views/account/Profile/ProfileContent.jsx` | `91d521996d9a` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Seven forwarded props eliminated; existing AuthLayout and WorkspaceLayout boundaries already key page/selection/revision; route bindings remain Profile. S02 checkpoint 02; final cross-edge/build revalidation pending. |
| `frontend/src/views/account/PublicProfile/index.js` | `67bd837822e0` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of PublicProfile.jsx, actual consumer routes/public-entry.js (isolated dynamic import); keep folder entry and no wrapper execution. |
| `frontend/src/views/account/PublicProfile/PublicProfile.jsx` | `f87bf46d880e` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Independent public entry, same 404 text for nonexistent/private, safe http/https URL guard with no credentials, encoded social path and noreferrer; no private session coupling. |
| `frontend/src/views/account/PublicProfile/PublicProfile.module.css` | `f6a4cf01ad00` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — All page/bio/links selectors used by public profile; external links and long bio wrap. |
| `frontend/src/views/auth/components/GoogleSignInButton/GoogleSignInButton.jsx` | `992a5635d3fe` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Shared native Button with static SVG, local separator and label; no SDK or third-party request. Both SignIn and SignUp callers checked.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/components/GoogleSignInButton/GoogleSignInButton.module.css` | `7653c47b31ee` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Local separator pseudo-elements and scoped Button/icon styling traced to GoogleSignInButton; no CSS duplication introduced. |
| `frontend/src/views/auth/components/GoogleSignInButton/index.js` | `a37780eb2c9a` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default export used by both authentication views. |
| `frontend/src/views/auth/ContinueAccount/ContinueAccount.jsx` | `68d3804d8780` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Verified candidates only, group by email with sessionKey row identity, preserve chooser pending/unavailable and explicit continueSession; no speculative memoization.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/ContinueAccount/ContinueAccount.module.css` | `02314d427652` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — All eight local classes used by grouped remembered-session presentation; overflow and multiline Button affordance preserved. |
| `frontend/src/views/auth/ContinueAccount/index.js` | `51a2af4e8527` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of ContinueAccount.jsx, actual consumer routes/public.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/auth/ForgotPassword/ForgotPassword.jsx` | `bebfd2cbfc89` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Read email selector and dispatch setEmail directly, avoid unrelated staySignedIn subscription. Retain password recovery provider and existing form contract; duplicate event cancellation noted for S03 consumer migration.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/ForgotPassword/index.js` | `0b04405edbf9` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default export of ForgotPassword. |
| `frontend/src/views/auth/Loading/index.js` | `a8b44a090b57` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of Loading.jsx, actual consumer routes/public.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/auth/Loading/Loading.jsx` | `00457b977056` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Selected-session retry and chooser commands remain owned by session provider; no local request duplicate.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/MFALogin/index.js` | `e990cbb4dda9` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of MFALogin.jsx, actual consumer routes/public.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/auth/MFALogin/MFALogin.jsx` | `60fb57343e6e` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Single view owns heading, feedback, local factor/code state and form; existing AuthLayout RuntimeBoundary keyed by page/session/revision retains reset boundary. useFeedbackActions only writes failure. S02 checkpoint 01; final consumer/build revalidation pending.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/MFALogin/MFALoginContent.jsx` | `9b5380f5f47a` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Merged form into MFALogin.jsx; remove six forwarded props, preserve submit/clear code/factor switch/deadline behavior. S02 checkpoint 01; final consumer/build revalidation pending. |
| `frontend/src/views/auth/RecoverySent/index.js` | `06df93d7388d` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of RecoverySent.jsx, actual consumer routes/public.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/auth/RecoverySent/RecoverySent.jsx` | `6601d088c004` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Direct email/cooldown selectors instead of subscribing to staySignedIn and binding unused clock/auth actions; keep local clock and resend guard.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/RegistrationCode/index.js` | `dcd61713467e` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of RegistrationCode.jsx, actual consumer routes/public.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/auth/RegistrationCode/RegistrationCode.jsx` | `9f94c89927d3` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Single view owns heading, feedback, validation and submit/check/resend/start-over; use existing Redux dispatch for email action without subscribing to draft. S02 checkpoint 01; final consumer/build revalidation pending.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/RegistrationCode/RegistrationCode.module.css` | `9825a8ae75b2` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Recipient and resend classes used by RegistrationCode, wraps email and retains status/feedback placement. |
| `frontend/src/views/auth/RegistrationCode/RegistrationCodeContent.jsx` | `392209fceedf` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Merged form into RegistrationCode.jsx; remove nine forwarded props and duplicate preventDefault. Preserve proof ownership in AuthenticationProvider/useRegistration, deadline checks, cooldown, status/link, CSS and Mailpit link. S02 checkpoint 01; final consumer/build revalidation pending. |
| `frontend/src/views/auth/RegistrationLink/index.js` | `b9cff1038f71` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of RegistrationLink.jsx, actual consumer routes/public.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/auth/RegistrationLink/RegistrationLink.jsx` | `2ba01916062a` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Read email only with direct selector; preserve verifyLink and route action.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/RegistrationVerified/index.js` | `c23e6a00f6b1` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of RegistrationVerified.jsx, actual consumer routes/public.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/auth/RegistrationVerified/RegistrationVerified.jsx` | `10588e945d87` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Localized status and explicit navigation, no unnecessary state.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/ResetPassword/index.js` | `c35a1cdbcd93` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of ResetPassword.jsx, actual consumer routes/public.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/auth/ResetPassword/ResetPassword.jsx` | `980e33254a42` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Local password, provider link status, retry/invalid distinction and guarded submission; S03 proof/field contract revisit.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/ReturnToSignIn/index.js` | `52c1e75ebc99` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of ReturnToSignIn.jsx, actual consumer routes/public.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/auth/ReturnToSignIn/ReturnToSignIn.jsx` | `92a1a9ba7b3d` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Explicit heading/feedback and link; no intermediary component.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/SignIn/index.js` | `55aa3b88f10b` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default export of SignIn. |
| `frontend/src/views/auth/SignIn/SignIn.jsx` | `be6da02aebad` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Fix Redux migration defect: old functional setFailure payload is stored as function by reducer; dispatch clearFailure(key) atomic conditional reset only for invalid credentials. Preserve local password, form and login/Google contracts. S03 revisit field lifecycle.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/SignIn/SignIn.module.css` | `7d63c770ce63` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Options and verifying styles match both JSX usages; no dead selector in this module. |
| `frontend/src/views/auth/SignInTimeout/index.js` | `348e744091a3` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of SignInTimeout.jsx, actual consumer routes/public.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/auth/SignInTimeout/SignInTimeout.jsx` | `6d59e78134e6` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Use canonical route ID for route resource lookup; keep timeout illustration and replace navigation.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/SignInTimeout/SignInTimeout.module.css` | `4ec2310ac833` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Status and illustration styles mapped to timeout view; no shared animation dependency. |
| `frontend/src/views/auth/SignUp/index.js` | `6325c659a639` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default export of SignUp. |
| `frontend/src/views/auth/SignUp/SignUp.jsx` | `bfd1af59baac` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Local username/password, shared email/staySignedIn, field error contract, explicit signup heading and Google entry; S03 assess narrower field feedback and validation library, S02 resource selector pending.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/auth/SignUp/SignUp.module.css` | `3d57bb47302c` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Heading CSS custom property and switch styles used by owning view. |
| `frontend/src/views/security/ActiveSessions/ActiveSessions.jsx` | `fe8b5aa6744f` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Preserve snapshot-bound confirmation, read readiness and all three revoke actions. S02 checkpoint 03; final cross-edge/build revalidation pending. |
| `frontend/src/views/security/ActiveSessions/ActiveSessions.module.css` | `71acfca286bf` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Sessions/actions/details/help styles and native summary presentation; source CSS contract only. |
| `frontend/src/views/security/ActiveSessions/ActiveSessionsContent.jsx` | `bae8fbed5c28` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — 7 forwarded props removed; existing route/session/revision boundary retained. S02 checkpoint 03; final cross-edge/build revalidation pending. |
| `frontend/src/views/security/ActiveSessions/index.js` | `86b71c01beb5` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of ActiveSessions.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/security/AuthorizedApps/AuthorizedApps.jsx` | `053460835aa0` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Preserve read-ready admission, Google link/unlink and password fallback; dispatch auth email without reading draft. S02 checkpoint 03; final cross-edge/build revalidation pending.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/security/AuthorizedApps/AuthorizedAppsContent.jsx` | `24d88fad4a9e` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — 7 forwarded props removed; existing route/session/revision boundary retained. S02 checkpoint 03; final cross-edge/build revalidation pending. |
| `frontend/src/views/security/AuthorizedApps/index.js` | `5e6e2800a572` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of AuthorizedApps.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/security/components/AuthenticatorQR/AuthenticatorQR.jsx` | `48be765a5429` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Browser-local vendored QR generation, memoized by enrollment URI, quiet zone and SVG path, fallback manual key. Never send secret to external QR service. Vendor provenance remains S05. |
| `frontend/src/views/security/components/AuthenticatorQR/index.js` | `c8ec83f6807a` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct export used by MFAEnrollment. |
| `frontend/src/views/security/components/RecoveryCodes/index.js` | `e099499b3816` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct export used by enrollment and management; separate one-time code presentation. |
| `frontend/src/views/security/components/RecoveryCodes/RecoveryCodes.jsx` | `a5dbb945aaa1` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Localized text-file header/warning; existing ephemeral codes, acknowledgement and Blob download unchanged. No network, persistence or new dependency. |
| `frontend/src/views/security/components/SessionExpiredDialog/index.js` | `07401e25a9fd` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct lazy entry consumed by ApplicationProvider. |
| `frontend/src/views/security/components/SessionExpiredDialog/SessionExpiredDialog.jsx` | `5ddddd3b6b04` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Native Dialog alertdialog, unique accessible labels and explicit sign-out/sign-in actions owned by ApplicationProvider; no sensitive proof persistence. |
| `frontend/src/views/security/components/SessionExpiredDialog/SessionExpiredDialog.module.css` | `53320a370212` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Dialog size, heading, overflow and actions scoped to expired-session view; shared Button style hook. |
| `frontend/src/views/security/components/StepUpFields/index.js` | `4cb9d4b68af4` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Named hook export used by account/security views; default export retained for full dead-export audit S05. |
| `frontend/src/views/security/components/StepUpFields/StepUpFields.jsx` | `7879cdd9af81` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Render status failure/retry, readiness and MFA factor fields for account action; no password owner or authorization claim; preserve distinction from team password confirmation. |
| `frontend/src/views/security/components/StepUpFields/useSensitiveAction.jsx` | `17d7a72388f5` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Compose existing useStepUp proof/fields for four observed account/security callers; keep ephemeral proof outside Redux; S03 review scope/admission and subscriptions. |
| `frontend/src/views/security/GoogleConnection/GoogleConnection.jsx` | `2885d31c6a05` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Preserve link/unlink password validation, step-up proof and password cleanup. S02 checkpoint 03; final cross-edge/build revalidation pending.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/security/GoogleConnection/GoogleConnectionContent.jsx` | `4c22bae6ade6` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — 9 forwarded props removed; existing route/session/revision boundary retained. S02 checkpoint 03; final cross-edge/build revalidation pending. |
| `frontend/src/views/security/GoogleConnection/index.js` | `57e9e200f408` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of GoogleConnection.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/security/MFAEnrollment/index.js` | `849efa08b5c0` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of MFAEnrollment.jsx, actual consumer routes/load.js mfaEnrollmentModule (deferred); keep folder entry and no wrapper execution. |
| `frontend/src/views/security/MFAEnrollment/MFAEnrollment.jsx` | `e437e73127a4` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Preserve password/setup/recovery/expired/review branches, timer, mounted guard, issuance and cancellation. S02 checkpoint 03; final cross-edge/build revalidation pending.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/security/MFAEnrollment/MFAEnrollmentContent.jsx` | `d4b9f13e7438` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — 6 forwarded props removed; existing route/session/revision boundary retained. S02 checkpoint 03; final cross-edge/build revalidation pending. |
| `frontend/src/views/security/MFAManagement/index.js` | `f558a375ebec` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of MFAManagement.jsx, actual consumer routes/load.js mfaManagementModule (deferred); keep folder entry and no wrapper execution. |
| `frontend/src/views/security/MFAManagement/MFAManagement.jsx` | `9bce5cd8c8db` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Preserve regenerate/disable branches, mounted guard, factor reset, uncertain outcome review and session reconciliation. S02 checkpoint 03; final cross-edge/build revalidation pending.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/security/MFAManagement/MFAManagementContent.jsx` | `bbb6325efe00` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — 8 forwarded props removed; existing route/session/revision boundary retained. S02 checkpoint 03; final cross-edge/build revalidation pending. |
| `frontend/src/views/security/MFASettings/index.js` | `ae8265337d83` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of MFASettings.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/security/MFASettings/MFASettings.jsx` | `6923b02def6e` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Preserve server-advertised MFA capabilities, read readiness, refresh and back. S02 checkpoint 03; final cross-edge/build revalidation pending.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/security/MFASettings/MFASettings.module.css` | `0b434a25609b` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Recovery count and status rows mapped to MFASettings; preserve responsive layout. |
| `frontend/src/views/security/MFASettings/MFASettingsContent.jsx` | `0c94d6f3c0eb` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — 8 forwarded props removed; existing route/session/revision boundary retained. S02 checkpoint 03; final cross-edge/build revalidation pending. |
| `frontend/src/views/teams/components/TeamReauthentication/index.js` | `4f6267a47906` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Shared default and named validity predicate consumed by both team views. |
| `frontend/src/views/teams/components/TeamReauthentication/TeamReauthentication.jsx` | `dcbe11ed89a7` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Team password + optional factor and readiness checks differ from account step-up; both LeaveTeam and TeamMembers use common canReauthenticate contract; S03 review stale readiness/cleanup. |
| `frontend/src/views/teams/CreateTeam/CreateTeam.jsx` | `b4e9d271767c` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Route view and ready-only local form/panel in one file; preserve explicit TeamPage render-prop, local hook lifetime, existing keys, feedback and route commands.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/teams/CreateTeam/CreateTeam.module.css` | `7176e29db756` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — create/createIdentity/name used by form and responsive avatar layout; scoped native form and Button selectors. |
| `frontend/src/views/teams/CreateTeam/CreateTeamContent.jsx` | `f004bf6064e9` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Local implementation moved to owning route view; retain ready-only component boundary and existing props rather than run hooks before readiness. |
| `frontend/src/views/teams/CreateTeam/index.js` | `c5cef23ac729` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of CreateTeam.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/teams/LeaveTeam/index.js` | `3f9d9324aebd` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of LeaveTeam.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/teams/LeaveTeam/LeaveTeam.jsx` | `9d0d4121c5be` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Route view and ready-only local form/panel in one file; preserve explicit TeamPage render-prop, local hook lifetime, existing keys, feedback and route commands.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/teams/LeaveTeam/LeaveTeam.module.css` | `003a2ac041b4` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — leave/options classes and native fieldset layout used by current leave/delete form; responsive margin retained. |
| `frontend/src/views/teams/LeaveTeam/LeaveTeamContent.jsx` | `ee6149fa5d07` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Local implementation moved to owning route view; retain ready-only component boundary and existing props rather than run hooks before readiness. |
| `frontend/src/views/teams/TeamAccess/index.js` | `ed0ea1a84124` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of TeamAccess.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/teams/TeamAccess/TeamAccess.jsx` | `eafbb14f8149` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Route view and ready-only local form/panel in one file; preserve explicit TeamPage render-prop, local hook lifetime, existing keys, feedback and route commands. |
| `frontend/src/views/teams/TeamAccess/TeamAccessContent.jsx` | `c44c1294fe7d` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Local implementation moved to owning route view; retain ready-only component boundary and existing props rather than run hooks before readiness. |
| `frontend/src/views/teams/TeamList/index.js` | `ca33445fb347` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of TeamList.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/teams/TeamList/TeamList.jsx` | `cc6a66c012cc` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Route view and ready-only local form/panel in one file; preserve explicit TeamPage render-prop, local hook lifetime, existing keys, feedback and route commands. |
| `frontend/src/views/teams/TeamList/TeamList.module.css` | `e6e76ac75e73` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — All seven classes used by TeamList; current-card state and responsive single-column layout retained. |
| `frontend/src/views/teams/TeamList/TeamListContent.jsx` | `c3efb21e40cc` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Local implementation moved to owning route view; retain ready-only component boundary and existing props rather than run hooks before readiness. |
| `frontend/src/views/teams/TeamMembers/index.js` | `91e1e74d289f` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of TeamMembers.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/teams/TeamMembers/TeamMembers.jsx` | `2b2c4993fa90` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Route view and ready-only local form/panel in one file; preserve explicit TeamPage render-prop, local hook lifetime, existing keys, feedback and route commands.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/teams/TeamMembers/TeamMembers.module.css` | `a699bb6e86d2` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — members/invite/sensitive classes map to current invitation and ownership transfer forms; responsive single-column invite retained. |
| `frontend/src/views/teams/TeamMembers/TeamMembersContent.jsx` | `83bdc9dec88f` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Local implementation moved to owning route view; retain ready-only component boundary and existing props rather than run hooks before readiness. |
| `frontend/src/views/teams/TeamPage/index.js` | `ec0b4e3e8db4` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default export of TeamPage; six route views use the same boundary. |
| `frontend/src/views/teams/TeamPage/TeamPage.jsx` | `b33665ad2660` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — TeamPage owns account/route scope, existing workspace label context, read snapshot, grant acquisition and scoped commands; previous TeamRoutes implementation merged with guards and UI feedback retained; direct write-only setEmail dispatch. S03/S04 re-review async/read/mutation cross-edges.; S02.11 re-read affected symbol/consumer, removed stale resource or unused hook, no additional coverage credit. |
| `frontend/src/views/teams/TeamProfile/index.js` | `b0a60c4353f2` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of TeamProfile.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/teams/TeamProfile/TeamProfile.jsx` | `4823c3d4366f` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Route view and ready-only local form/panel in one file; preserve explicit TeamPage render-prop, local hook lifetime, existing keys, feedback and route commands.; S02.08 re-read affected source and selector call sites; catalog branch/type contract migrated, full cross-edge/runtime review pending. |
| `frontend/src/views/teams/TeamProfile/TeamProfile.module.css` | `bd1ed0319bd6` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — profile/cover/coverLogo/profileForm/unavailableControl map to owning form; static inline SVG, local responsive styling. |
| `frontend/src/views/teams/TeamProfile/TeamProfileContent.jsx` | `0e62b555205f` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Local implementation moved to owning route view; retain ready-only component boundary and existing props rather than run hooks before readiness. |
| `frontend/src/views/teams/TeamRoutes/index.js` | `595332bfcc87` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Sole TeamPage import removed; no separate TeamRoutes export required. |
| `frontend/src/views/teams/TeamRoutes/TeamRoutes.jsx` | `311941ddc7bc` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Implementation and helpers moved to TeamPage, not deleted as behavior; local load revision, ready guard, abort cleanup, access acquisition and recovery preserved. |
| `frontend/src/views/workspaces/PersonalWorkspace/index.js` | `e037bc1dece1` | SOURCE_OR_RESOURCE | REVIEWED_KEEP — Direct default re-export of PersonalWorkspace.jsx, actual consumer routes/private.routes.jsx (static); keep folder entry and no wrapper execution. |
| `frontend/src/views/workspaces/PersonalWorkspace/PersonalWorkspace.jsx` | `07ec3fb4e24c` | SOURCE_OR_RESOURCE | REVIEWED_CHANGED — Direct route view owns heading, feedback, local workspace form/read state and scope. Outer WorkspaceLayout boundary already keyed by route/team/selection/revision; retain scoped reads and mounted/ready guards.; S02.11 re-read affected symbol/consumer, removed stale resource or unused hook, no additional coverage credit. |
| `frontend/src/views/workspaces/PersonalWorkspace/PersonalWorkspaceContent.jsx` | `c471e879692b` | SOURCE_OR_RESOURCE | REVIEWED_REMOVED — Implementation moved to PersonalWorkspace; route boundary supplies identity, no separate forwarded scope props. |

### S03 (80 paths)

| Path | Baseline blob | Kind | Review / evidence |
|---|---|---|---|
| `frontend/src/components/preferences/LanguageSetting/index.js` | `1c90f110f2ff` | SOURCE | INVENTORIED |
| `frontend/src/components/preferences/LanguageSetting/LanguageSetting.jsx` | `552121f83d9e` | SOURCE | INVENTORIED |
| `frontend/src/components/preferences/LanguageSetting/LanguageSetting.module.css` | `8aa714c2c304` | SOURCE | INVENTORIED |
| `frontend/src/components/preferences/RegionalSettings/index.js` | `a4841f722f14` | SOURCE | INVENTORIED |
| `frontend/src/components/preferences/RegionalSettings/RegionalSettings.jsx` | `de513129456e` | SOURCE | INVENTORIED |
| `frontend/src/components/preferences/RegionalSettings/RegionalSettings.module.css` | `79c86b70d496` | SOURCE | INVENTORIED |
| `frontend/src/components/security/FactorField/FactorField.jsx` | `ab3146eba456` | SOURCE | INVENTORIED |
| `frontend/src/components/security/FactorField/index.js` | `ca1e66e133b9` | SOURCE | INVENTORIED |
| `frontend/src/components/security/NewPasswordField/index.js` | `2eb5a9feb51b` | SOURCE | INVENTORIED |
| `frontend/src/components/security/NewPasswordField/NewPasswordField.jsx` | `1bc28a16d77c` | SOURCE | INVENTORIED |
| `frontend/src/components/team/TeamAvatar/index.js` | `5f25fb104009` | SOURCE | INVENTORIED |
| `frontend/src/components/team/TeamAvatar/TeamAvatar.jsx` | `ee91e982acb6` | SOURCE | INVENTORIED |
| `frontend/src/components/team/TeamAvatar/TeamAvatar.module.css` | `5d68a726c551` | SOURCE | INVENTORIED |
| `frontend/src/components/team/TeamLayout/index.js` | `86c0c9ee88d4` | SOURCE | INVENTORIED |
| `frontend/src/components/team/TeamLayout/TeamLayout.module.css` | `f03fb7e90a80` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Anchor/Anchor.jsx` | `8509f5d18eb8` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Anchor/index.js` | `9a7196d17dc0` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Breadcrumb/Breadcrumb.jsx` | `73ace07c5a1d` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Breadcrumb/Breadcrumb.module.css` | `82c6df2977ff` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Breadcrumb/index.js` | `10c957f91fa6` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Button/Button.jsx` | `0a1c8b66cb22` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Button/Button.module.css` | `38c5e36bcbcb` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Button/index.js` | `e7ec6b8123d1` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/ConfirmDialog/ConfirmDialog.jsx` | `caa7d281a6ae` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/ConfirmDialog/ConfirmDialog.module.css` | `606aa35ee16b` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/ConfirmDialog/index.js` | `a7092a94aa49` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Dialog/Dialog.jsx` | `b33bb211f69a` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Dialog/Dialog.module.css` | `5c2ac7815ec9` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Dialog/index.js` | `f372a5253bc6` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Form/Form.jsx` | `da5c8d043d9b` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Form/FormActions.jsx` | `deadf23bd7eb` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Form/index.js` | `21b18ad185d5` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Input/index.js` | `0bb4563a7f49` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Input/Input.jsx` | `8a785ff4dff6` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Input/Input.module.css` | `9d44812c9b4b` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Input/InputField.jsx` | `227e7a754141` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Input/Textarea.jsx` | `7082a0a7a64c` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/ReadFailure/index.js` | `6ca1ff6013d4` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/ReadFailure/ReadFailure.jsx` | `9b02e0319b9b` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/RuntimeBoundary/index.js` | `97867c87d323` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/RuntimeBoundary/RuntimeBoundary.jsx` | `bb1f31a683b0` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/RuntimeBoundary/RuntimeBoundary.module.css` | `6f7fa77363f9` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Select/index.js` | `392e43640e21` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Select/Select.jsx` | `815080aaee6f` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Settings/index.js` | `9582c8af2127` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Settings/SettingGroup.jsx` | `0a42801a5bc8` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Settings/SettingRow.jsx` | `182ee839fdd6` | SOURCE | INVENTORIED |
| `frontend/src/components/ui/Settings/Settings.module.css` | `ae6413597b21` | SOURCE | INVENTORIED |
| `frontend/src/core/security/auth-links.js` | `e5512d7ad958` | SOURCE | INVENTORIED |
| `frontend/src/core/security/mfa-enrollment.js` | `e9f3cdac27ab` | SOURCE | INVENTORIED |
| `frontend/src/core/security/mfa-factor.js` | `a50dafac2eac` | SOURCE | INVENTORIED |
| `frontend/src/core/security/mfa-login.js` | `8d6a15bd6b7d` | SOURCE | INVENTORIED |
| `frontend/src/core/security/password.js` | `cad9a9e88256` | SOURCE | INVENTORIED |
| `frontend/src/core/security/registration-proof.js` | `5fe7a36dd9b5` | SOURCE | INVENTORIED |
| `frontend/src/core/session/remembered-accounts.js` | `5021d4ff89b5` | SOURCE | INVENTORIED |
| `frontend/src/core/session/session-store.js` | `b70a3f59b745` | SOURCE | INVENTORIED |
| `frontend/src/core/session/session.js` | `44f35085bf8c` | SOURCE | INVENTORIED |
| `frontend/src/core/session/team-selection.js` | `552fb1ffc191` | SOURCE | INVENTORIED |
| `frontend/src/core/validation/identity.js` | `3bfc5a6d9169` | SOURCE | INVENTORIED |
| `frontend/src/core/validation/profile.js` | `7cc3d011d8ba` | SOURCE | INVENTORIED |
| `frontend/src/core/validation/server-errors.js` | `9bd3bb17830e` | SOURCE | INVENTORIED |
| `frontend/src/core/validation/text.js` | `4a1d32c3afa3` | SOURCE | INVENTORIED |
| `frontend/src/core/validation/workspace.js` | `d2564bb4aae9` | SOURCE | INVENTORIED |
| `frontend/src/hooks/authFlowScope.js` | `d800bd007b52` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useAccountRead.js` | `a0bc7605c75e` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useAccountScope.js` | `7fa5850eb227` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useAction.js` | `952cab6b5465` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useCountdown.js` | `1ef2956d9e4b` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useEmailChange.js` | `230053561ff2` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useFormValidation.js` | `0531af8f425b` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useGoogleConnection.js` | `6d117a230c53` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useHealth.js` | `2148237805c2` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useMFAStatus.js` | `6818b5c9f777` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useMountedRef.js` | `1b0e6936cf31` | SOURCE | INVENTORIED |
| `frontend/src/hooks/usePasswordRecovery.js` | `3c57135ecaed` | SOURCE | INVENTORIED |
| `frontend/src/hooks/usePrimaryLogin.js` | `3758c618d03b` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useRegistration.js` | `7288053c68ca` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useScopedRead.js` | `e4a2d6383745` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useSession.js` | `1aaeb7c14210` | SOURCE | INVENTORIED |
| `frontend/src/hooks/useStepUp.js` | `efadece5cb16` | SOURCE | INVENTORIED |

### S04 (21 paths)

| Path | Baseline blob | Kind | Review / evidence |
|---|---|---|---|
| `frontend/src/config/http.config.js` | `4ad269f1a28c` | SOURCE | INVENTORIED |
| `frontend/src/config/runtime.js` | `b6936900bb46` | SOURCE | INVENTORIED |
| `frontend/src/config/session.config.js` | `f5674a592f03` | SOURCE | INVENTORIED |
| `frontend/src/core/http/api.js` | `7b9cdefeb23d` | SOURCE | INVENTORIED |
| `frontend/src/core/http/contract.js` | `09ffe43ef36e` | SOURCE | INVENTORIED |
| `frontend/src/core/http/error.js` | `a8b38fb5dc96` | SOURCE | INVENTORIED |
| `frontend/src/core/http/policy.js` | `73759a5b541f` | SOURCE | INVENTORIED |
| `frontend/src/core/http/request.js` | `c28e32c92a6e` | SOURCE | INVENTORIED |
| `frontend/src/services/accountService.js` | `de750497163a` | SOURCE | INVENTORIED |
| `frontend/src/services/authService.js` | `33bef330b458` | SOURCE | INVENTORIED |
| `frontend/src/services/contracts/account.contract.js` | `d2b2304c0da3` | SOURCE | INVENTORIED |
| `frontend/src/services/contracts/auth.contract.js` | `c40a08a7f580` | SOURCE | INVENTORIED |
| `frontend/src/services/contracts/mfa.contract.js` | `dacf1468489d` | SOURCE | INVENTORIED |
| `frontend/src/services/contracts/notification.contract.js` | `78352ac7efa2` | SOURCE | INVENTORIED |
| `frontend/src/services/contracts/session.contract.js` | `326aadd6f41e` | SOURCE | INVENTORIED |
| `frontend/src/services/contracts/workspace.contract.js` | `5ba185271e2a` | SOURCE | INVENTORIED |
| `frontend/src/services/mfaService.js` | `68f37637e5a8` | SOURCE | INVENTORIED |
| `frontend/src/services/notificationService.js` | `9bab61066702` | SOURCE | INVENTORIED |
| `frontend/src/services/publicProfileService.js` | `2f25b80b77c4` | SOURCE | INVENTORIED |
| `frontend/src/services/sessionService.js` | `11d4a1b660a4` | SOURCE | INVENTORIED |
| `frontend/src/services/workspaceService.js` | `32c084b4b024` | SOURCE | INVENTORIED |

### S05 (24 paths)

| Path | Baseline blob | Kind | Review / evidence |
|---|---|---|---|
| `frontend/browser-gate.mjs` | `5f1834ad2723` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/dev/components/index.html` | `c76ef1cf6444` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/dev/components/main.jsx` | `8cdd2d2a6774` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/dev/components/Showcase.module.css` | `a4a5e68d81b6` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/index.html` | `1820bf19c456` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/jsconfig.json` | `2076aee266b5` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/package.json` | `09ff0be47002` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/README.md` | `4138d80a9eaa` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/scripts/check-dist.mjs` | `5b1263b761ef` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/scripts/report-build.mjs` | `38d5cdc19b6b` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/scripts/trace-ui.mjs` | `30c1ddff168a` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/src/core/browser/download.js` | `87868d86ce73` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/src/core/preferences/index.js` | `d642c36271bd` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/src/core/preferences/react.js` | `9e61c277a502` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/src/core/preferences/store.js` | `373304dfdc73` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/src/styles/global.css` | `a2ee17547751` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/src/styles/index.css` | `ff15f65e1104` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/src/styles/themes/dark.css` | `10838d7c0296` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/src/styles/themes/light.css` | `d67ad28ca308` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/src/styles/tokens.css` | `8dffdc9a16c5` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/src/styles/utilities.css` | `8c5e9a531ac2` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |
| `frontend/src/vendor/qrcode.LICENSE` | `150770c0fc29` | VENDOR | INVENTORIED |
| `frontend/src/vendor/qrcode.mjs` | `444522524987` | VENDOR | INVENTORIED |
| `frontend/vite.config.js` | `fe5b3c4c9128` | SOURCE_CONFIG_OR_ASSET | INVENTORIED |

### S06 (46 paths)

| Path | Baseline blob | Kind | Review / evidence |
|---|---|---|---|
| `account_data.go` | `21cce6e05b33` | SOURCE_OR_RESOURCE | INVENTORIED |
| `account_lifecycle.go` | `2cf1f4655617` | SOURCE_OR_RESOURCE | INVENTORIED |
| `account_security.go` | `ab881eb7b710` | SOURCE_OR_RESOURCE | INVENTORIED |
| `auth_notifications.go` | `6329a8419c7a` | SOURCE_OR_RESOURCE | INVENTORIED |
| `config.go` | `e62d21bd0225` | SOURCE_OR_RESOURCE | INVENTORIED |
| `database.go` | `089e4118df27` | SOURCE_OR_RESOURCE | INVENTORIED |
| `email_change_reauth.go` | `da175d39d6c3` | SOURCE_OR_RESOURCE | INVENTORIED |
| `email_change.go` | `731267f4a0e7` | SOURCE_OR_RESOURCE | INVENTORIED |
| `go.mod` | `ccff9cd7464e` | SOURCE_OR_RESOURCE | INVENTORIED |
| `go.sum` | `367b7d29e8db` | SOURCE_OR_RESOURCE | INVENTORIED |
| `google.go` | `1553173b13e4` | SOURCE_OR_RESOURCE | INVENTORIED |
| `ingress.go` | `be76fd39cfe0` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mail_locale.go` | `0e7eddc4ad67` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mail_templates.go` | `8f3f025d3289` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mail.go` | `8863d8fcb7c3` | SOURCE_OR_RESOURCE | INVENTORIED |
| `main.go` | `d6745acbf296` | SOURCE_OR_RESOURCE | INVENTORIED |
| `maintenance.go` | `4069ea8f65f8` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mfa_config.go` | `b5e6c8745652` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mfa_disable.go` | `f067a089c0d4` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mfa_enrollment.go` | `b04d2b8a1329` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mfa_key_lifecycle.go` | `2c61a9ce8fba` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mfa_login.go` | `e4689ce52762` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mfa_recovery_lifecycle.go` | `5098f3d1b9e1` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mfa_recovery.go` | `78494c7d7e4d` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mfa_secret.go` | `c35ac35201b4` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mfa_status.go` | `09f27728b9d2` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mfa_stepup.go` | `2bddc0861fd6` | SOURCE_OR_RESOURCE | INVENTORIED |
| `mfa_totp.go` | `995da1be68ab` | SOURCE_OR_RESOURCE | INVENTORIED |
| `notification_preferences.go` | `8306bf3df860` | SOURCE_OR_RESOURCE | INVENTORIED |
| `password_policy.go` | `2d89dfcf5ccc` | SOURCE_OR_RESOURCE | INVENTORIED |
| `password_recovery.go` | `89d07e565ff8` | SOURCE_OR_RESOURCE | INVENTORIED |
| `password_reset_link.go` | `383709171f92` | SOURCE_OR_RESOURCE | INVENTORIED |
| `password.go` | `edbfd47c8d91` | SOURCE_OR_RESOURCE | INVENTORIED |
| `profile.go` | `980c24c95444` | SOURCE_OR_RESOURCE | INVENTORIED |
| `registration_verification.go` | `98895a658773` | SOURCE_OR_RESOURCE | INVENTORIED |
| `resources/lang/en.json` | `1b83df7c7bf3` | SOURCE_OR_RESOURCE | INVENTORIED |
| `resources/lang/vi.json` | `1f95a24d5456` | SOURCE_OR_RESOURCE | INVENTORIED |
| `resources/templates/mail/layout.html` | `cf4c836418b9` | SOURCE_OR_RESOURCE | INVENTORIED |
| `resources/templates/mail/layout.txt` | `fb894db24cca` | SOURCE_OR_RESOURCE | INVENTORIED |
| `schema.go` | `2f02d7e83dd5` | SOURCE_OR_RESOURCE | INVENTORIED |
| `session_transport.go` | `217850844442` | SOURCE_OR_RESOURCE | INVENTORIED |
| `session.go` | `0ddccfacb3c9` | SOURCE_OR_RESOURCE | INVENTORIED |
| `sign_in_methods.go` | `1f6ff6997ac4` | SOURCE_OR_RESOURCE | INVENTORIED |
| `user.go` | `ae45fb7ae61e` | SOURCE_OR_RESOURCE | INVENTORIED |
| `username.go` | `3843aa1be05f` | SOURCE_OR_RESOURCE | INVENTORIED |
| `workspace.go` | `8bf4e30d8cee` | SOURCE_OR_RESOURCE | INVENTORIED |

### S07 (132 paths)

| Path | Baseline blob | Kind | Review / evidence |
|---|---|---|---|
| `.env.example` | `34a37ce97c94` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/email_change_constraints.sql` | `2d108cd75b6d` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/email_change_link_constraints.sql` | `1ae496ee57fb` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/google_first_association.sql` | `bc15c53df88f` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/identity_constraints.sql` | `4848ce1b52d4` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/identity_preflight.sql` | `244fa8a77b4e` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/mfa_active_empty.sql` | `7d7b2c997eaa` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/mfa_active_rollback_preserved.sql` | `961269fcb2c4` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/mfa_active_rollback_seed.sql` | `c10c09e5394f` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/mfa_login_empty.sql` | `747859420fbe` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/mfa_login_rollback_preserved.sql` | `b987d519bb7b` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/mfa_login_rollback_seed.sql` | `e3a990fa958a` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/mfa_pending_empty.sql` | `b16d6d8f45b8` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/mfa_pending_seed.sql` | `28f623817102` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/mfa_recovery_empty.sql` | `970f9de618b3` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/mfa_recovery_rollback_preserved.sql` | `e210363fbade` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/mfa_recovery_rollback_seed.sql` | `3f108ec78b56` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/reauthentication_constraints.sql` | `a5340e0652b7` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/recovery_retirement_preserved.sql` | `ce315c7d6c8a` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/recovery_retirement_removed.sql` | `9f8d325e3413` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/recovery_retirement_restored.sql` | `dacdce9ea006` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/recovery_retirement_seed.sql` | `4dd5aa6f5e4b` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/session_constraints.sql` | `ef0a3c4d685f` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/session_policy_rollback_legacy.sql` | `100d58514660` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/session_policy_rollback_restored.sql` | `b8f7e265cca1` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/session_policy_rollback_seed.sql` | `650a9a063e9e` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/session_preflight.sql` | `74e2b895f399` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/session_rollback_legacy.sql` | `dc507dc45c36` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/session_rollback_restored.sql` | `5dc0bee58662` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/session_rollback_seed.sql` | `195e786d7b9e` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/sign_in_methods.sql` | `863b46f61e1c` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/checks/username_constraints.sql` | `334ea79cea61` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000001_create_users.down.sql` | `cc1f647d21e9` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000001_create_users.up.sql` | `6bd652bfd311` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000002_create_email_verifications.down.sql` | `36f9207a85c4` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000002_create_email_verifications.up.sql` | `77f2d92a5915` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000003_create_sessions.down.sql` | `180974db46ef` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000003_create_sessions.up.sql` | `f0b53837a268` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000004_create_user_oauth_accounts.down.sql` | `22ea390f817f` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000004_create_user_oauth_accounts.up.sql` | `0083350846ed` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000005_create_google_oauth_requests.down.sql` | `2208cd14accb` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000005_create_google_oauth_requests.up.sql` | `182a9a78f9d1` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000006_create_user_profiles.down.sql` | `41d44f9c44d9` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000006_create_user_profiles.up.sql` | `9a0e1536331f` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000007_create_password_reset_links.down.sql` | `ef7b4abea180` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000007_create_password_reset_links.up.sql` | `529f4b367e35` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000008_create_reauthentication_proofs.down.sql` | `4fb6532aa837` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000008_create_reauthentication_proofs.up.sql` | `739b7a056712` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000009_create_email_change_requests.down.sql` | `7cf3fca9c6d0` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000009_create_email_change_requests.up.sql` | `6058d1f1d094` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000010_create_pending_totp_enrollments.down.sql` | `f61d2df1cb66` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000010_create_pending_totp_enrollments.up.sql` | `5460bf4640c9` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000011_create_user_totp_credentials.down.sql` | `258a5f11f117` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000011_create_user_totp_credentials.up.sql` | `6b8cae806114` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000012_create_totp_recovery_codes.down.sql` | `ed18444e152c` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000012_create_totp_recovery_codes.up.sql` | `68c97cda91dc` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000013_create_mfa_login_proofs.down.sql` | `b2cb8e27b9eb` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000013_create_mfa_login_proofs.up.sql` | `2bf94d7739ce` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000014_create_mfa_verification_budgets.down.sql` | `ed96b982d2c1` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000014_create_mfa_verification_budgets.up.sql` | `94cbfb5f2a51` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000015_create_auth_rate_limits.down.sql` | `953f3c689606` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000015_create_auth_rate_limits.up.sql` | `dc35c5914e66` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000016_create_workspaces.down.sql` | `1ebc60080a8c` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000016_create_workspaces.up.sql` | `8f47becc7954` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000017_create_workspace_memberships.down.sql` | `15c1cc9a7b67` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000017_create_workspace_memberships.up.sql` | `d047650371fb` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000018_create_workspace_invitations.down.sql` | `88df7db9096e` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000018_create_workspace_invitations.up.sql` | `4b3c0f6627c1` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000019_create_account_deletion_guards.down.sql` | `9457b73e4869` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000019_create_account_deletion_guards.up.sql` | `c961709dac00` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000020_create_workspace_session_grants.down.sql` | `fe6e5ec7d630` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000020_create_workspace_session_grants.up.sql` | `92568aba9a07` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000021_create_security_events.down.sql` | `426fe551abfa` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000021_create_security_events.up.sql` | `9c9f3b9f898c` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000022_create_notification_preferences.down.sql` | `d31413b96ebd` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/migrations/000022_create_notification_preferences.up.sql` | `69bf4af510f2` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/account_lifecycle.sql` | `5fd61052b41c` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/auth_rate_limits.sql` | `72456e2e85cf` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/email_change_requests.sql` | `0e7aae80f715` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/email_verifications.sql` | `3b55c952bc36` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/google_oauth_requests.sql` | `010df3c0f551` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/locks.sql` | `6f1e37d89c17` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/maintenance.sql` | `ed91cfd90eed` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/mfa_key_lifecycle.sql` | `161b177a6265` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/mfa_login_proofs.sql` | `3ca580396d1f` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/mfa_verification_budgets.sql` | `d3bdf2ce2666` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/notification_preferences.sql` | `86939493ee49` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/password_reset_links.sql` | `8b6481936338` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/pending_totp_enrollments.sql` | `f9630f4eea32` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/reauthentication_proofs.sql` | `5d85bf2f8581` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/security_events.sql` | `3477cc01c9ce` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/sessions.sql` | `809d05c43683` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/totp_recovery_codes.sql` | `823c2586baf2` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/user_oauth_accounts.sql` | `8aff7bbcdacb` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/user_profiles.sql` | `fdc85bc8e8cc` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/user_totp_credentials.sql` | `eecafac550bd` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/users.sql` | `97fd306c232c` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/workspace_session_grants.sql` | `1dcd71aee733` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/query/workspace.sql` | `c64621412597` | SOURCE_OR_CONFIG | INVENTORIED |
| `db/sqlc/account_lifecycle.sql.go` | `825264967040` | GENERATED | INVENTORIED |
| `db/sqlc/auth_rate_limits.sql.go` | `2c71c0a20d7e` | GENERATED | INVENTORIED |
| `db/sqlc/db.go` | `468d1fa3b688` | GENERATED | INVENTORIED |
| `db/sqlc/email_change_requests.sql.go` | `a1dc9aa2f3eb` | GENERATED | INVENTORIED |
| `db/sqlc/email_verifications.sql.go` | `7128b84d5797` | GENERATED | INVENTORIED |
| `db/sqlc/google_oauth_requests.sql.go` | `c926c0716d7f` | GENERATED | INVENTORIED |
| `db/sqlc/locks.sql.go` | `b0036975eb56` | GENERATED | INVENTORIED |
| `db/sqlc/mfa_login_proofs.sql.go` | `e65eec2fb1a7` | GENERATED | INVENTORIED |
| `db/sqlc/mfa_verification_budgets.sql.go` | `81e336fb70d8` | GENERATED | INVENTORIED |
| `db/sqlc/models.go` | `61c7164b33f4` | GENERATED | INVENTORIED |
| `db/sqlc/notification_preferences.sql.go` | `f42b87a04a4e` | GENERATED | INVENTORIED |
| `db/sqlc/password_reset_links.sql.go` | `f354ffd0a389` | GENERATED | INVENTORIED |
| `db/sqlc/pending_totp_enrollments.sql.go` | `b91c04bb7416` | GENERATED | INVENTORIED |
| `db/sqlc/reauthentication_proofs.sql.go` | `acaf65c2d1cc` | GENERATED | INVENTORIED |
| `db/sqlc/security_events.sql.go` | `993563fcf884` | GENERATED | INVENTORIED |
| `db/sqlc/sessions.sql.go` | `9952f17f5382` | GENERATED | INVENTORIED |
| `db/sqlc/totp_recovery_codes.sql.go` | `4866968ddbd7` | GENERATED | INVENTORIED |
| `db/sqlc/user_oauth_accounts.sql.go` | `17caedcb348a` | GENERATED | INVENTORIED |
| `db/sqlc/user_profiles.sql.go` | `3e4cdbc29a50` | GENERATED | INVENTORIED |
| `db/sqlc/user_totp_credentials.sql.go` | `762280ddd318` | GENERATED | INVENTORIED |
| `db/sqlc/users.sql.go` | `d82da1c6fdf6` | GENERATED | INVENTORIED |
| `db/sqlc/workspace_session_grants.sql.go` | `8eaecad9689e` | GENERATED | INVENTORIED |
| `db/sqlc/workspace.sql.go` | `55d0eeb007df` | GENERATED | INVENTORIED |
| `deploy/bdspro.service` | `2644eeb8f429` | SOURCE_OR_CONFIG | INVENTORIED |
| `deploy/Caddyfile` | `0b35567b10ea` | SOURCE_OR_CONFIG | INVENTORIED |
| `deploy/frontend-release.mjs` | `80746097ae07` | SOURCE_OR_CONFIG | INVENTORIED |
| `deploy/publish-frontend.sh` | `747e0c1f1dfd` | SOURCE_OR_CONFIG | INVENTORIED |
| `deploy/README.md` | `55dff25d6575` | SOURCE_OR_CONFIG | INVENTORIED |
| `docker-compose.yml` | `6540244f7b0e` | SOURCE_OR_CONFIG | INVENTORIED |
| `Makefile` | `25ec9f73c209` | SOURCE_OR_CONFIG | INVENTORIED |
| `scripts/auth-gate.sh` | `81ad981975cd` | SOURCE_OR_CONFIG | INVENTORIED |
| `scripts/report-http-latency.py` | `5f298fbeb276` | SOURCE_OR_CONFIG | INVENTORIED |
| `sqlc.yaml` | `c3b93845a15b` | SOURCE_OR_CONFIG | INVENTORIED |

### S08 (101 paths)

| Path | Baseline blob | Kind | Review / evidence |
|---|---|---|---|
| `.agents/skills/architecture-research/SKILL.md` | `c8d06ae8da4e` | DOCUMENT | INVENTORIED |
| `.agents/skills/developer-practice/SKILL.md` | `8ba0e1db1b3f` | DOCUMENT | INVENTORIED |
| `.gitignore` | `47974de9eb89` | OTHER | INVENTORIED |
| `AGENTS.md` | `a4ed00574e4e` | DOCUMENT | INVENTORIED |
| `auth_integration_test.go` | `48768ebb89b1` | EXISTING_CHECK | INVENTORIED |
| `auth_notifications_test.go` | `b54ea860ff64` | EXISTING_CHECK | INVENTORIED |
| `browser_gate_test.go` | `0487d5c2272e` | EXISTING_CHECK | INVENTORIED |
| `browser_mail_test.go` | `16abe12e24ec` | EXISTING_CHECK | INVENTORIED |
| `config_environment_test.go` | `976df0d1810d` | EXISTING_CHECK | INVENTORIED |
| `DECISIONS.md` | `9fe220d8cc52` | DOCUMENT | INVENTORIED |
| `docs/engineering/ACCOUNT_SETTINGS.md` | `a9eb5fb29cc4` | DOCUMENT | INVENTORIED |
| `docs/engineering/CORE_FOUNDATION.md` | `d0707123d611` | DOCUMENT | INVENTORIED |
| `docs/engineering/DECISION_TEMPLATE.md` | `bf63ccdd7a77` | DOCUMENT | INVENTORIED |
| `docs/engineering/FRONTEND_CANONICAL_OWNERSHIP.md` | `bd12f5399507` | DOCUMENT | INVENTORIED |
| `docs/engineering/FRONTEND_COMPONENT_ROUTING.md` | `8093474debf1` | DOCUMENT | INVENTORIED |
| `docs/engineering/FRONTEND_LANGUAGE_FOUNDATION.md` | `4d8ce4f55c31` | DOCUMENT | INVENTORIED |
| `docs/engineering/FRONTEND_MODULE_CONTENT_STANDARD.md` | `c9aa78350382` | DOCUMENT | INVENTORIED |
| `docs/engineering/FRONTEND_OPERATION_LIFECYCLE.md` | `2e2ca21ff054` | DOCUMENT | INVENTORIED |
| `docs/engineering/FRONTEND_PRODUCT_EXPERIENCE.md` | `2a63817c27d6` | DOCUMENT | INVENTORIED |
| `docs/engineering/FRONTEND_RELEASE_WORKFLOW.md` | `64f4d784aef8` | DOCUMENT | INVENTORIED |
| `docs/engineering/FRONTEND_RUNTIME_BUILD_PERFORMANCE.md` | `b19553575420` | DOCUMENT | INVENTORIED |
| `docs/engineering/FRONTEND_RUNTIME_FOUNDATION.md` | `58060776c453` | DOCUMENT | INVENTORIED |
| `docs/engineering/FRONTEND_STANDARD.md` | `26bd5efd4099` | DOCUMENT | INVENTORIED |
| `docs/engineering/FRONTEND_STYLE_RESOURCE_OWNERSHIP.md` | `e0fdb7aa38ff` | DOCUMENT | INVENTORIED |
| `docs/engineering/FRONTEND_TRACEABILITY.md` | `9e1fe3b070e5` | DOCUMENT | INVENTORIED |
| `docs/engineering/REGIONAL_APPEARANCE_MAIL.md` | `e40593d01967` | DOCUMENT | INVENTORIED |
| `docs/engineering/TEAM_SETTINGS.md` | `836393c394ef` | DOCUMENT | INVENTORIED |
| `docs/engineering/WORKFLOW.md` | `7f95ef918575` | DOCUMENT | INVENTORIED |
| `docs/requirements/RQ-02-S3.md` | `875ff498718d` | DOCUMENT | INVENTORIED |
| `docs/research/DESIGN_CASE_TEMPLATE.md` | `f55649e09b4c` | DOCUMENT | INVENTORIED |
| `docs/research/GO_PROJECT_ORIGINS.md` | `10893e340fd6` | DOCUMENT | INVENTORIED |
| `docs/research/README.md` | `a1a18971a710` | DOCUMENT | INVENTORIED |
| `docs/research/REQUIREMENTS_AND_EVIDENCE.md` | `1982ba6622dd` | DOCUMENT | INVENTORIED |
| `docs/research/RQ-02-HISTORY.md` | `b2e20edf0dc0` | DOCUMENT | INVENTORIED |
| `docs/research/SOURCE_BASELINE.md` | `20dd3c0633af` | DOCUMENT | INVENTORIED |
| `docs/tasks/DEV-001.md` | `0a76a9ef1e85` | DOCUMENT | INVENTORIED |
| `docs/tasks/EMAIL-AUTH-V1.md` | `8e9f3001db55` | DOCUMENT | INVENTORIED |
| `docs/tasks/FE-ROUTER-001.md` | `3626f1cd2b07` | DOCUMENT | INVENTORIED |
| `docs/tasks/FE-UI-FOUNDATION-001.md` | `e60b3574b2de` | DOCUMENT | INVENTORIED |
| `docs/tasks/M01-1-IDENTITY-INTEGRITY.md` | `52cd69bf3b77` | DOCUMENT | INVENTORIED |
| `docs/tasks/M02-SESSION-CORE.md` | `9b9da5ebb39e` | DOCUMENT | INVENTORIED |
| `docs/tasks/M03-SESSION-UX.md` | `ab53d71652bd` | DOCUMENT | INVENTORIED |
| `docs/tasks/M04-1-PASSWORD-SECURITY.md` | `be7076ea3cf6` | DOCUMENT | INVENTORIED |
| `docs/tasks/M04-5-EMAIL-CHANGE.md` | `4c0a39dccb5d` | DOCUMENT | INVENTORIED |
| `docs/tasks/M04-6-SIGN-IN-METHODS.md` | `2ba731484afb` | DOCUMENT | INVENTORIED |
| `docs/tasks/M04-8-AUTH-INTEGRATION-GATE.md` | `cb687d20d609` | DOCUMENT | INVENTORIED |
| `docs/tasks/REQ-06-CANONICAL-SOURCE.md` | `38ec38c20cb6` | DOCUMENT | INVENTORIED |
| `docs/tasks/REQ-06-FILE-INVENTORY.md` | `d087f1858c5a` | DOCUMENT | INVENTORIED |
| `docs/tasks/REQ-06-SOURCE-AUDIT.md` | `93a6b6af5544` | DOCUMENT | INVENTORIED |
| `docs/tasks/RQ-DB-BASELINE-001.md` | `bc76cbf077e5` | DOCUMENT | INVENTORIED |
| `docs/tasks/RQ-IAM-BASELINE-RELEASE.md` | `078215200c67` | DOCUMENT | INVENTORIED |
| `docs/tasks/RQ-IAM-FINAL-HANDOFF.md` | `938ec5099a7e` | DOCUMENT | INVENTORIED |
| `docs/tasks/RQ-IAM-MASTER-FLOW.md` | `841694ff10ca` | DOCUMENT | INVENTORIED |
| `docs/tasks/RQ-IAM-POSTMAN-EVIDENCE-01.md` | `ea192f69f07a` | DOCUMENT | INVENTORIED |
| `docs/tasks/RQ-IAM-POSTMAN-EVIDENCE-02.md` | `e17f8fceca9f` | DOCUMENT | INVENTORIED |
| `docs/tasks/RQ-IAM-POSTMAN-EVIDENCE-03.md` | `f1ff8c5a7406` | DOCUMENT | INVENTORIED |
| `docs/tasks/RQ-IAM-SEC-TRACKER.md` | `efa4d2b123df` | DOCUMENT | INVENTORIED |
| `docs/tasks/RQ-IAM-SEC05.md` | `b32209b40575` | DOCUMENT | INVENTORIED |
| `docs/tasks/RQ-IAM-SECURITY-POLICY.md` | `6398b4f2db37` | DOCUMENT | INVENTORIED |
| `docs/tasks/RQ-IAM-WORKSPACE-UI.md` | `cc78236189b9` | DOCUMENT | INVENTORIED |
| `docs/tasks/RQ-RUNTIME-PERFORMANCE.md` | `89bf0ce32c5f` | DOCUMENT | INVENTORIED |
| `email_change_reauth_test.go` | `9a9ed5f3979f` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/account-contract.test.js` | `bc297eff4ded` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/api.test.js` | `ae5a3b39f1a4` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/architecture.test.js` | `01f37fc59afc` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/auth-links.test.js` | `970edf6276e6` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/content.test.js` | `e0115c4a54e7` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/initial-page.test.js` | `2eee6e561b1d` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/issuance-contract.test.js` | `6b654b2cb61f` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/mfa-enrollment.test.js` | `5fc8347b5032` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/mfa-factor.test.js` | `886ccf281f68` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/mfa-login.test.js` | `87fe469c15e8` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/mutation-contract.test.js` | `55d6f5c5645e` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/password.test.js` | `a9b93d2b1a44` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/preferences.test.js` | `7958db1f2fe7` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/registration-contract.test.js` | `a3d7ed95ec92` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/registration-proof.test.js` | `859daa90e3b8` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/routes.test.js` | `d787152cbeb6` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/session-inspection.test.js` | `d2048fd0678a` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/session-store.test.js` | `4cf0849974e6` | EXISTING_CHECK | INVENTORIED |
| `frontend/src/workspace-contract.test.js` | `43b84c0f13de` | EXISTING_CHECK | INVENTORIED |
| `google_first_association_test.go` | `1751a28e1ec4` | EXISTING_CHECK | INVENTORIED |
| `HANDOFF.md` | `210a44a556ce` | DOCUMENT | INVENTORIED |
| `mail_templates_test.go` | `a846a0a55bd0` | EXISTING_CHECK | INVENTORIED |
| `mail_test.go` | `856df3e0f3e6` | EXISTING_CHECK | INVENTORIED |
| `mfa_config_test.go` | `38776ec60168` | EXISTING_CHECK | INVENTORIED |
| `mfa_enrollment_runtime_test.go` | `a3a4e577f366` | EXISTING_CHECK | INVENTORIED |
| `mfa_enrollment_test.go` | `a0a04430dc04` | EXISTING_CHECK | INVENTORIED |
| `mfa_login_persistence_test.go` | `ff0aa3e74514` | EXISTING_CHECK | INVENTORIED |
| `mfa_login_test.go` | `3192d1270e20` | EXISTING_CHECK | INVENTORIED |
| `mfa_recovery_persistence_test.go` | `ec066aa8ba3b` | EXISTING_CHECK | INVENTORIED |
| `mfa_recovery_test.go` | `8dfd15b30e02` | EXISTING_CHECK | INVENTORIED |
| `mfa_replay_test.go` | `66fe3362fa19` | EXISTING_CHECK | INVENTORIED |
| `mfa_secret_test.go` | `662d40c0e47c` | EXISTING_CHECK | INVENTORIED |
| `mfa_totp_test.go` | `8833645a2292` | EXISTING_CHECK | INVENTORIED |
| `README.md` | `f85989a580a5` | DOCUMENT | INVENTORIED |
| `REQUIREMENTS.md` | `f3b9c7fb6c6e` | DOCUMENT | INVENTORIED |
| `runtime_contract_test.go` | `6f881faad871` | EXISTING_CHECK | INVENTORIED |
| `session_transport_test.go` | `e019048d70d3` | EXISTING_CHECK | INVENTORIED |
| `TODO.md` | `6c8dc98fe22d` | DOCUMENT | INVENTORIED |
| `username_test.go` | `b46366c1b06b` | EXISTING_CHECK | INVENTORIED |


## S01 checkpoint 01 — Named route policy and binding migration

- Input checkpoint: 44254a8e894749f20cb9a9a763b4f674ad413d2f; working source tree before ledger update: 8d90402b053517ac4e5b488bdd9ea87406d7c5a1. Dev baseline remains 9f40fc0d107a4146bb11d0f6915ba93e7fe7c6ab. No branch update.
- CR-01/02/03, TD-012/013/014/016/029: 45 named immutable route declarations in auth.policy.js and workspace.policy.js; one literal route ID per definition; derived policy maps, named group/access/flow/deferred/feature/chrome identities at routes/constants.js. Existing serialized IDs, URL paths and policy values retained. Layout is now supplied once per route group; all 45 bindings use named route ID references. Direct ordinary view imports, deferred MFA loaders, heading, route IDs, history and flow contracts retained. Self navSection marker resolves to the same route ID in the derived pages registry. Do not change wire OAuth intent, proof status, native literals or operation intents just because strings overlap route IDs.
- Migrated ApplicationProvider, initial-page, session controller, operation feedback, flow controller, Login/Email/Google/Recovery flow, navigation/location/load, AuthLayout, WorkspaceLayoutContent, PageFrame, server field-error route predicates, useSession, usePrimaryLogin, usePasswordRecovery, useEmailChange, useGoogleConnection, TeamRoutes and relevant account/auth/security/team/workspace view callers. Updated report-build signup policy and trace-ui named-binding discovery. Node-consumed server-errors uses a relative import. No dependency or test/CI change.
- Source tree diff from S00: 61 code/script paths changed (60 modified, 1 added routes/constants.js; 0 removed). Before/after lexical policy comparison: 45/45 policy definitions match after resolving named values and self navSection; 21/21 auth and 24/24 workspace binding IDs/ordinary components/headings match; deferred expressions now select their existing route-declared key. This is a source comparison, not executable behavior verification. Existing checks remain unchanged and were not run. No build or typecheck performed.
- S01 is WIP, not closed. GitHub code search returned incomplete results, so exact repository-wide raw route caller closure cannot yet be certified. Continue reading remaining primary files and cross-boundary callers (including entry/index modules, JSX props, navigation callbacks and route-valued maps), distinguish wire/data strings; review current imports and symbol exports, all route-path and access flows; verify existing build/report/trace compatibility. Reconcile any remaining consumers and source findings, then record per-file semantic evidence in the register; no file-level full semantic coverage increment claimed solely from these migrations. S02 stays OPEN until S01 source closure. S08 runtime/build acceptance remains pending. No new test files or CI.


## S01 checkpoint 02 — Lumi-ct route declaration and App composition

User explicitly revised the route target: direct config imports, exported publicRoutes/privateRoutes arrays, explicit path/component/layout per object, readable subgroups, App + React Router orchestration. Reference read at datvtph41107/lumi-ct e3aa365c82295c44363697e39b97aceb43b08c49: client/src/config/routes.config.tsx, config/index.tsx, routes/routes.tsx and App.tsx. Do not copy lumi's auth/security policy or eager loading mechanically.

- Canonical definitions now live in frontend/src/config/routes.config.js and route.constants.js. Public API is routePublic.<name> / routePrivate.<name>, with .id for navigation, .path for durable browser paths, .renderPath for React Router matching including transient flows. Three non-exported definitions share policy references inside config; no 45 named-export aliases. pages.js derives lookups only. One transient path builder. Existing route IDs, URLs, access and policy values remain. Constants are imported directly from config, not a route re-export.
- public.routes.jsx exports 20 public bindings; private.routes.jsx exports 25 private bindings. Each declares id/path/component/layout/heading with config property references and direct ordinary component imports. Explicit sections group related features. Onboarding is private but keeps AuthLayout. The isolated /u/:username entry retains its separate loader and does not mount the session-aware App; its path is also in config. Deferred MFA views remain lazy. Delete auth.policy.js, workspace.policy.js, auth.routes.jsx, workspace.routes.jsx, routes/constants.js, old public.routes.js (replaced by public-entry.js).
- App directly composes BrowserRouter > ApplicationProvider > AppRoutes. AppRoutes selects a lazy public/private collection by access; compose.jsx compiles each once into React Router route objects grouped by Layout reference, applies guest/session guards, and calls useRoutes through RouteRenderer. This deliberately restores explicit layout per route at user's request, while preserving persistent workspace shell identity. The previous S01 layout 45-to-2 declaration target is superseded; no per-screen layout instances are created on each navigation. Onboarding now loads the private collection; actual chunk impact has not been measured. No new package or new tests.
- Migrated the previously changed route callers to the same config property syntax. Updated main startup, profile link, report-build and trace-ui to the new collection/entry paths. Core server field error rules now import metadata from config, restoring inward dependency. Source comparison: 45/45 previous policy values and layout-group labels identical; 20 public + 25 private, 45 unique bindings with config ID/path and access/layout consistency; no mismatches in that comparison. File tree relative to checkpoint 01: 60 modified, 5 added, 6 removed before ledger update. The user-facing route declaration requirement is implemented; S01 still WIP until remaining cross-tree consumers and full semantic source review are completed. No runtime, build, typecheck, benchmark or test execution claimed. No dev publication.


## S01 checkpoint 03 — Routing responsibility and explicit view presentation

User correction: heading is not a router responsibility. Route binding now has id/path/component/layout only. Removed all 45 heading declarations, heading map, Layout headings prop, PageFrame Heading prop and SignUpHeading export. 36 distinct view entry modules cover 45 bindings (29 heading-rendering views, 7 special views retain own heading/structure); each explicitly composes PageHeading and/or PageFeedback. SignUp reads its route copy directly and owns its className and spacing. Other shared views use usePageCopy to preserve current display-page semantics (including loading and shared confirmation screens). PageHeading is a pure UI component with colocated CSS; PageFrame owns card, focus, document.title and inherited visual tokens. PageFeedback remains in normal rendered order and is included on screen-level runtime fallbacks via beforeFallback. A suspended/failed view no longer shows its former layout-generated heading; browser visual/runtime acceptance remains pending. No title/resource values changed. Full static resource selector and semantic ownership migration remain S02.

- Auth compact/compactFrame/signupIntro presentation flags removed from route config; AuthLayout/presentation.js owns 9 compact pages, 4 compact frames and signup intro. Sidebar selection and team chrome are calculated from WorkspaceLayoutContent's existing sections and named route references; navSection/chrome removed from config. Mailbox confirmation copy alias moved to PageFrame/copy.js and shared by document title, view copy and trace-ui. Three local route-definition aliases became unnecessary and were inlined. Session/access/proof policy and serialized URL/ID definitions unchanged. Existing simplePages export is retained solely for the existing read-only check, derived from layout metadata; remove or reconcile during final compatibility review rather than edit tests now.
- Moved FlowBoundary and flow declaration/loading ownership to app/flows, lazyFeature to app, useRouteAction to hooks (same scoped semantics; actual consolidation in S03). SessionExpiredDialog lazy import belongs to ApplicationProvider. Migrate known callers, main startup and artifact/trace scripts. Removed 4 route paths, leaving 10. Keep compose (shared React Router compiler/guards), pages (derived metadata), route-groups (artifact manifest and loader declarations), load (shared preload), location/navigation, public-entry and two declaration arrays plus index. Do not force seven files if it breaks Node artifact metadata, lazy or scope boundaries; further simplification requires consumer evidence.
- Source tree relative to checkpoint 02: 55 modified + 9 new + 4 deleted paths before ledger; includes view composition, layout and shared UI, app/flow owners, configuration, routing and tooling. No backend, database, dependency, new test/CI or dev ref changes. No compile/build, runtime, full-tree symbol scan or benchmark claimed. Default branch code search yielded no useful results; remaining full consumer sweep and existing check compatibility must be reviewed before S01 closure. Source-only checkpoint, S01 remains WIP. Next: finish exact import/caller coverage and source closure, then S02.


## S01 checkpoint 04 — Redux selected session foundation

User approved Redux Toolkit and React Redux after comparing Lumi-CT's store, slices, core and services. Do not copy token storage, reducer side effects, permission cache or singleton lifecycle. Naming and organization must describe actual responsibilities; no new generic flow/policy system. Dependency exception applies to these two packages only.

- Parent 2b82196998b937c71a6ad81b601b6c2fce5b9bb2; tree 3755245d0c20c980fd480531f23b1133b44d9062. Add redux/store.js, redux/slices/session.slice.js and redux/hooks.js. App owns one store per session-aware mount; public profile remains isolated. Redux replaces selected session and confirmed profile useState allocations and SessionContext. Existing useSession import re-exports the Redux hook pending full caller review; no parallel React state or context for these fields. selectedRef is a stable read-only accessor to current store data. Selection change clears profile atomically; profile acceptance remains behind matchesProfile check. Reuse sessionMetadata whitelist and explicitly project known decoded profile fields. No passwords, OTPs, OAuth proofs, raw API response or runtime objects enter the store. DevTools disabled, no Redux persistence. Existing browser storage, cookie/session monitor, restoration, candidate checks, operation and proof revisions retain current behavior at source level.
- No migration of candidate, navigation, feedback, operation or draft context yet; Flow removal remains outstanding. Review all selectedRef consumers and profile shape, then replace Flow registry and names with actual owners. No measured performance claim.
- npm view @reduxjs/toolkit@2.8.2 failed with DNS EAI_AGAIN. Dependencies pinned to 2.8.2 and 9.2.0; real lockfile, install, build and browser acceptance blocked until registry/runtime access. No new tests/CI, no dev update. Existing source checks may reference removed SessionContext; do not rewrite to conceal failures. File register remains INVENTORIED pending exhaustive semantic review. S01 WIP.


## S01 checkpoint 05 — Remove route-owned authentication provider identities

- Parent e94978f172562d89dfcb81e6744799747a29010a. Removed FlowKind and all 19 flow properties from route config. Removed flows.js and FlowBoundary.jsx. One direct providerForPage(page) selection in app/flows/providers.js returns named lazy providers by existing named route IDs, without a string enum, Object.fromEntries registry or second lookup. Renamed four implementation files AuthenticationProvider, PasswordResetProvider, EmailChangeProvider, GoogleAccountProvider; no change to their operations. Both layouts compose the selected component directly, at the existing position outside PageFrame and keyed screen. Provider type remains stable within a group; layout/account remount and route revision behavior unchanged by design. Preload and artifact report consume the same named module entry and promise; no eager auth import introduced. The 19 memberships were derived from the prior config and compared by group (6 auth, 3 recovery, 7 email, 3 Google). Browser URLs, render paths, access, proof-preservation and deferred view fields unchanged. No general claim that other config fields are canonical.
- The remaining app/flows folder, context hooks, cancellation registration, useFlowController and authFlowScope still require ownership and naming review; do not claim the full subsystem removed. Provider selection still has one conditional because state must survive transitions between screens and preload must work before a view loads. Further native route nesting must account for these semantics. Existing checks unchanged; compatibility not certified. Also normalized ApplicationProvider indentation after prior Context removal.
- Actual npm registry probe in container (node v22.16.0, npm 10.9.2, npm view @reduxjs/toolkit@2.8.2 version --fetch-retries=0 --fetch-timeout=5000) failed EAI_AGAIN. No build, install, genuine lockfile or runtime evidence. Full consumer sweep hit connector call limit; no complete coverage claimed. No new tests/CI, no new dependencies, no dev update. S01 remains WIP.


## S01 checkpoint 06 — Redux session candidate and connection ownership

- Parent 4f8dab6ba4e24604f1208b308e61dbae1c9d36e4. Extend existing session slice, not another store: candidate metadata, last inspection (route ID/revision/results) and connection status. Selection atomically clears profile and old inspection and resets connection. Keep persistent metadata registry and server verification in existing Core; Redux holds presentation snapshots only. Actions project records through existing sessionMetadata whitelist; no Error, promise, callback, token or arbitrary response in store. Preserve metadata and inspection equality checks and route/revision gate before dispatch; createSelector derives verified/pending/unavailable/chooser state using same conditions as prior useMemo. No cached authorization. Remove three React state allocations and SessionCandidatesContext provider; existing hook now reads selectors with current navigation revision. Session controller passes through identity/candidates without rebuilding projections. Runtime restore attempt, candidate sequence, verification marker and effects remain private; not serialized or copied into Redux. Existing session actions stay render-bound. No new dependencies, test files, CI or dev ref update.
- Source checks: compare existing chooser predicates, candidate result shape from core/session/session.js, selection reset ordering and all changed modules. No claim of whole-repository caller coverage. Full context and provider ownership, route config, proof lifecycle and operation remain unresolved. npm registry re-probed with node v22.16.0 / npm 10.9.2: EAI_AGAIN; install/lockfile/build/browser acceptance still blocked. S01 WIP. Do not treat this checkpoint as PASS.


## S01 checkpoint 07 — Authentication draft ownership and cancellation

- Parent d388013e318d826eac2946ca9a315573e7854b24. One authentication slice owns shared email, staySignedIn, newEmail and cooldown deadline. App initializes only these explicit non-credential values, never the runtime object. Remove AuthContext, AccountContext and ClockContext providers, useFlowController and the former useCooldown state implementation. Existing useAuth/useAccount/useClock consumers read Redux state and dispatch the same field changes; retained import exports do not maintain parallel state. Native React useLocalClock still owns the visible one-second interval; no ticking Redux dispatch. Ordinary navigation resets remember preference and non-email login input as before; clearProof calls current owner cancellation, drops startup proof and atomically resets newEmail/deadline. Verification callbacks, revision refs, passwords, OTPs and OAuth tokens remain outside Redux. No new dependency or persistence; DevTools still disabled. Cooldown rejects non-finite duration rather than storing Infinity. App retains a narrow FlowContext for transition/cancellation until all callback consumers are migrated; no claim the entire flow subsystem is gone.
- Source reviewed: ApplicationProvider, former useFlowController, useCountdown, store and session selectors, four authentication providers, relevant SignIn/SignUp/Registration/Recovery/ChangeEmail/Mailbox screens and useEmailChange/usePasswordRecovery/useRegistration. Existing source-check compatibility and whole-tree callers not fully checked. Actual registry probe returned EAI_AGAIN; no lockfile/install/build/browser verification. No tests/CI or dev update. S01 WIP.


## S01 checkpoint 08 — Single operation admission and feedback state

- Parent 249e162eaddacc9cd3273e3cfcf3e80e13d3a5d3. New operation slice owns busy, notice, failure and scoped field issue; one global operation lock is read synchronously from Redux before dispatching startOperation and released in finally. Removed inFlight ref and React busy state. Existing stale/skipped/completed/failed outcomes, origin callback capture, isCurrent check before admission, no automatic retry and error reconciliation retained. OperationContext exposes only the executable perform callback; consumers select busy from Redux. POP uses the synchronous isBusy() read. No action callback, Error object, raw proof or credential is dispatched. Scope of a field issue is reduced to route ID, revision and canonical sessionKey; selector uses same visibility gate. Startup feedback is calculated once in App; setNotice/setFailure receive existing localized descriptors, not raw errors. Removed FeedbackContext and its React state and useMemo projection. Session slice owns expired display metadata; explicit setter/reset semantics retained (selection change does not silently discard expired warning). UI consumers read same public hook contracts. No new tests/CI, dependencies or branch update.
- Existing useOperationFeedback retains transport error interpretation and session reconciliation only; application orchestration and verification Context remain. Reviewed source for session controller, proof providers, registration/recovery/email/Google hooks, action scope and feedback callsites sampled. Existing checks and exhaustive callers remain outstanding; no runtime equivalence asserted. Actual npm view @reduxjs/toolkit@2.8.2 version --fetch-retries=0 --fetch-timeout=5000 returned EAI_AGAIN in current environment (Node 22.16.0/npm 10.9.2); lockfile/install/build remain blocked. S01 WIP.


## S01 checkpoint 09 — Authentication provider organization and private verification ownership

- Parent e782e4212dd43b953e6ef0060cb0680f04bec3b4. Move seven app/flows files into app/authentication with the former lifecycle module replaced by verification.js. Remove FlowContext/useFlowControl, public mutable cancel/startup refs and duplicate transition alias; NavigationContext exposes its existing commitRoute for proof-preserving screen transitions. A per-App verification instance privately owns only five startup proof fields, the active cancellation callback and explicit readStartup/register/clear methods. Registration consumes startup exactly as before, cleanup unregisters only its own callback, clear invokes active owner before discarding startup and resetting Redux drafts. Existing proof revisions and owner unmount invalidation remain. Do not replace one-time proof or callbacks with Redux state. The four providers keep their own proof hooks; selection and preloading still share one providerForPage mapping and lazy promise. Context hooks named useAuthentication, usePasswordReset, useEmailVerification, useGoogleAccount; no compatibility alias. Rename authFlowScope to verification-request.js and its helpers to captureVerificationRevision/captureVerificationRequest without changing guard logic. Remove duplicate setNewEmail('') from email proof cleanup because verification.clear already resets the draft; remove unused newEmail pass-through from hook. No business contract, route ID or URL change.
- Source inspection: all 70 non-index view JS/JSX files and all 45 hooks/layout/routes/script JS/JSX/MJS files at parent enumerated and scanned for old symbols; 13 view consumers migrated. All five verification request consumers, two layouts, preloader, build report and App composition migrated. This is a targeted lexical consumer inventory, not full semantic review of 603 baseline paths. Existing tests unchanged; compatibility not yet certified. No new tests, CI, dependency or branch update. Current container confirmed Node 22.16.0/npm 10.9.2, npm view @reduxjs/toolkit@2.8.2 version --fetch-retries=0 --fetch-timeout=5000 failed EAI_AGAIN. Lockfile/install/build/browser remain blocked; S01 WIP. Remaining: review routing metadata, session command composition, direct Redux imports/selector subscriptions, full caller and source closure.


## S01 checkpoint 12 — Internal navigation identity and browser history

- Parent 1a7c1109a638f5da540d702294df4b34c8f685bb. React Router remains browser history/matching owner; internal page/teamId/revision cannot be inferred from location because multiple verification screens share '/'. Use one navigation slice in the existing Redux store, initialized from bootstrap's initialPage/requestedTeamId. Replace route useState and three mutable mirrors with selectors and read-only live accessors; preserve render captures and synchronous revision invalidation for existing proof/read/mutation consumers. Rename internal hook useRouteNavigation (public navigation context hook remains useNavigation). Commit only for changed identity or explicit restart; browser PUSH/REPLACE and POP behavior unchanged by design. Preserve deep link on initial loading, same-page restart, bounded team fallback, durable URLs, synthetic render paths and protected/guest guards. No credentials, callbacks, history objects or browser location in Redux. App preload and POP now read current confirmed profile/selection and expired status synchronously, avoiding a previous-render snapshot after Redux session updates. Feedback/candidate selectors no longer subscribe to navigation Context. Route guards subscribe directly to needed identity data. Store initialization now uses a named object, with safe fields only. Single resolvePath function handles team interpolation; bootstrap imports protectedPages from its defining module. No new dependency, test, CI or ref update.
- Source review of routing/app/session/verification/operation guards, 59 app/hooks/layouts/routes JS/JSX files for old hook and navigation ref writes; existing tests sampled read-only (18/19), not executed. Independent useScopedRead revisionRef is not navigation state. Existing local revision refs in feature hooks must remain independent. Full residual import/consumer review, lockfile and build/browser validation remain pending; previous npm registry failure unresolved and not re-probed this checkpoint. Route compiler grouping retained to preserve layout lifetime. S01 WIP; not PASS.


## S01 checkpoint 13 — Session restoration ownership and stale response guard

- Parent 25172d856aa61197115deefcbbedba7678ac8ac5. Reviewed current session slice, runtime hook, session-store metadata and identity checks, actual restore-profile decoder, server-field error contract, verification and cooldown hooks, navigation readiness and baseline 2b82196 implementation. Found same-record restore/retry race: a previous read can finish before React effect cleanup; checking only sameRecord and active cannot distinguish two attempts of the same record. Move restoreAttempt and verifiedProfile marker into existing session slice as restoreRevision and confirmedRevision. selectSession invalidates the old attempt synchronously; retryProfile increments revision but retains visible profile (as previously). receiveProfile marks current attempt confirmed; selectSessionConfirmed derives eligibility from matched profile plus current confirmation revision. Runtime effect checks live revision and identity before applying result or publishing failure, also at effect start; existing AbortController cleanup retained. Monitor, activity and preload use one confirmation predicate. Candidate inspection keeps its independent request sequence; no added retries or mutation replay. POP continues to require matching selection/profile as before. Remove redundant preload from initial restore because commitRoute already prepares its destination using current Redux state; retain explicit preload for restoration on an unchanged workspace route. Preserve server reconciliation of invalid sessions, one-time proof handling and browser URLs. No dependency, API, schema, tests/CI or dev ref change.
- Source comparison only, not runtime proof. Actual container probe: node v22.16.0, npm 10.9.2, npm view @reduxjs/toolkit@2.8.2 version --fetch-retries=0 --fetch-timeout=5000 returned EAI_AGAIN for registry.npmjs.org. Lockfile/install/build/browser acceptance still blocked. Exhaustive import/consumer and 34 baseline S01 file decisions not closed; no PASS, no publication. Next finish residual source inspection and reconcile cumulative coverage rather than introduce another framework.


## S01 checkpoint 14 — Source reconciliation and redundant cleanup/subscriptions

- Parent 3d332110b57d2ce3a6c491fb685f01624cbb1760. Enumerated full parent Git tree (613 blobs, not truncated), including 297 frontend src/script JS/JSX/MJS paths (includes tests/vendor). Checked 43 distinct foundation modules: all 38 app/config/redux/routes modules, App, main, report-build, trace-ui, useSessionRuntime. All 230 lexical local import specifiers resolved to actual tree paths (99 + 46 + 85); no selected obsolete Flow/context/route-group/old session-hook references in that scope. This is path resolution, not named-export, compilation, dynamic data or semantic proof. Other modules still need final residual verification. Reviewed startup, actions, auth providers and their verification hooks, route compiler, lazy entries, current Redux and session runtime. Keep one shared lazy import promise, matching override for non-resumable screens, layout grouping and separate proof lifecycle; they implement distinct requirements, not generic wrappers.
- Remove seven redundant post-selection clearProof invocations in useSessionController. choose synchronously calls onSelect, which clears for these seven destinations (none are in verificationPages); preserve all intentional pre-selection cleanup and recovery exception. Do not change MFA onMFARequired, proof issuance, server writes or reconciliation. All four auth providers now use existing dispatch-only useFeedbackActions rather than subscribing to unrelated feedback. PasswordReset and EmailChange dispatch the existing startCooldown action directly; EmailChange no longer subscribes to newEmail it only writes. Google selects only staySignedIn instead of the entire useAuth contract. SessionRuntime uses the already computed identity selectionKey. No new helper or dependency. No measured render claim.
- Reconcile all 34 S01 baseline paths against parent tree: 3 unchanged, 13 changed, 18 removed/moved with successor listed. Register rows remain INVENTORIED because path disposition and targeted source review do not prove complete symbol/consumer review. No claim of 34 semantic reviews or S01 PASS. Existing tests/CI unchanged, dev untouched. Previous npm registry error remains unresolved; no install/build performed in this checkpoint. Finish named-export/residual callers and genuine build/lockfile before publication. S01 WIP.


## S01 checkpoint 15 — Current chooser snapshot and named-import review

- Parent 59f5b053d8226ba4a10f87a79ab6babc505b0039. Found two stale-render opportunities introduced or exposed by synchronous Redux updates: ContinueAccount command checked a rendered verifiedCandidates list at operation admission; ApplicationProvider's deferred chooser redirect used rendered page/busy/candidate counts. Read the current selector snapshot at each decision instead. Keep render dependencies for scheduling, revision/account guard and server inspectProfile as authoritative confirmation. Do not block reconciliation of a completed server response because the background inspection UI later changes. No extra request, state copy, dependency, wrapper or change to API, route ID/path, persistence or backend. Review consumer ContinueAccount and session monitor/inspectProfile; preserve unavailable/pending distinction and continue-to-sign-in fallback. Race prevention is source-level reasoning, not observed runtime.
- Targeted named-import review at parent: all 32 hooks/layout JS/JSX paths (3 + 9 + 9 = 21 names), 14 explicit auth/account/security views (67 names), total 46 files and 88 named imports checked against the known current exports of app/context.js, routes/context.js, redux/hooks.js, app/authentication/context.js and verification.js (first 12-file batch covered first three contracts). Zero mismatches in these scoped checks. A larger attempted connector batch exceeded per-call tool limit; no credit for that attempt. Do not claim all 297 frontend script/source paths or all named exports reviewed. Previous 43-module path audit and 34-path baseline disposition remain applicable to unchanged files; modified files require re-review. Read existing architecture, routes, initial-page, session-inspection and mutation-contract checks without changing or executing them.
- Actual npm registry re-probe in container: Node v22.16.0, npm 10.9.2; npm view @reduxjs/toolkit@2.8.2 version --fetch-retries=0 --fetch-timeout=5000 failed EAI_AGAIN registry.npmjs.org. Lockfile/install/build/browser verification unavailable; no fabricated lockfile. S01 remains WIP: final per-symbol/consumer register and remaining import coverage not certified. No new tests/CI, no dev update.


## S01 checkpoint 16 — View consumer inventory, route parity and guest effect guard

- Parent e74147ffd47f324ccd91609be6f129fe6e542b07; parent tree 3c906dbb69bc30eeae4fe333500b7a7ef56df89b. Scanned all 70 non-index View JS/JSX files in five batches (16+16+16+16+6). Resolved 534 lexical local import paths (129+131+136+86+52) against Git tree, checked 127 named imports (43+39+35+8+2) against five current contracts: app/context.js, routes/context.js, redux/hooks.js, app/authentication/context.js, app/authentication/verification.js. Zero mismatches in those checks. No direct string arguments to navigate/commitRoute/choose, direct string equality against page/pageRef.current, or selected obsolete Flow/session hook imports detected by the scoped patterns. Not a complete AST/symbol audit; barrel exports, other frontend paths and other forms of route references remain subject to S05/S08 review. The 14 View files in checkpoint 15 are included here; do not add them again as distinct coverage.
- Parsed all 45 config records and 45 explicit public/private bindings (20/25): unique IDs, unique render paths, matching named config key for ID/path and expected Auth/Workspace layout, zero mismatches. Read createRoutes, navigation slice/hook, public entry, layouts, provider map, loader and build/trace scripts. Keep layout grouping, lazy modules, browser path overrides and the public profile entry; no change to their route membership or URL. This structural check is not execution of the compiler or browser.
- RequireGuest previously scheduled choose(null,page) from captured selection/page without checking the store when its passive effect ran. Now check current navigation page/revision, guest access and selected record before releasing selection. Use existing selectors and sameRecord, no state, new helper or request. Preserve guest unselection (no cookie logout), private guard and render grouping; source-level prevention of stale guest effect only, not a reproduced runtime incident. Include choose in effect dependencies; live guard prevents stale reruns from releasing a newer selection. AuthLayout and WorkspaceLayout use selectBusy/selectExpired instead of subscribing through operation/feedback hooks solely for busy/expired. Layouts needing only selection identity use existing sessionKey(selectSelectedSession(state)); SelectedWorkspace still reads user. No render benchmark claimed. Layout changes are cross-edge S02 work and must be revisited there.
- Prior baseline reconciliation 34/34 remains a path disposition, not 34 completed semantic reviews. No new dependency, tests, CI, API, database, URL, or dev update. npm registry blocker from prior checkpoints unresolved; not re-probed here. Lockfile/install/build/browser remain unverified. No PASS; outstanding consumer coverage and per-symbol evidence must be reconciled rather than inventing completion.


## S01 checkpoint 17 — Action owner decisions and collection consistency

- Parent 7d649fa542bc23e97d2ce8641d5b6c825054bcad, tree 231f5e75820afa59e719fdc1585bc80017896a90. The route module loader now calls the existing routeCollection(pages[page]) rather than repeating the Session-access predicate used by route compilation and trace-ui. Both old and new choose private only for Session; unknown page still defaults public, and prepareRoute still rejects unknown IDs. Keep prepareInitialRoute's distinct session-loading rule. No change to module entry, import promise, route IDs, browser path, access, layout or preloading behavior intended. No extra wrapper or dependency.
- Reviewed all 13 exported functions in the three unchanged baseline action files (7 account, 4 auth, 2 security); read actual implementation and direct call sites in useEmailChange, usePrimaryLogin, usePasswordRecovery, useGoogleConnection, AuthenticationProvider, ChangePassword, DeleteAccount, Profile. Retain these modules: they own multi-step request sequencing, proof mapping, validation, and current-scope guards rather than mere namespace aliases. Preserve lazy import boundaries; user preference for direct component imports does not require making mutation services eager. No changed action code. Three explicit REVIEWED_KEEP decisions in S01 register; full symbol graph and service/operation cross-edge review remain required in S03/S04/S05/S08. Do not count other 31 baseline rows as reviewed merely because paths have been reconciled. Original S00 coverage table is historical; current recorded S01 semantic decisions 3/34.
- Checked all 21 non-index component JS/JSX files (12+9): 47 local import paths resolved (33+14), no matches for scoped app context/flows/actions, route context/old hook/group, Redux imports or direct raw route calls/comparisons. This is lexical path/consumer inventory, not full component semantic review. Read App, main, initial-page, lazy-feature, context/verification, pages, provider map and useRouteNavigation again; not claiming all their dependencies and symbol consumers certified. Previous 70 View/45 binding inventory retained, subject to final changed-blob re-review.
- Actual container command node -v; npm -v; npm view @reduxjs/toolkit@2.8.2 version --fetch-retries=0 --fetch-timeout=5000: Node v22.16.0, npm 10.9.2, EAI_AGAIN registry.npmjs.org. No fabricated lockfile, no install/build/browser acceptance. No tests/CI, no dev ref update. Remaining S01 work: settle remaining file decisions against actual evidence, then record source closure separately from blocked runtime and move to S02 only with explicit outstanding gates. Unreferenced checkpoint retention is not guaranteed; verify SHA before resuming.


## S01 checkpoint 18 — Startup ownership and baseline route parity

- Parent c5d2a52247697b04c34769230104ed8f529a44c7, tree ef226706c0fbbb6ea75357cc19e83e0ad8166d52. Baseline comparison uses actual dev SHA 9f40fc0d107a4146bb11d0f6915ba93e7fe7c6ab matching register prefixes (not intermediate 2b82196, where two old paths already no longer exist). Read App/main/bootstrap/initial-page, loader, location/pages, public entry, lazy-feature, route constants, store, auth links, navigation hook, provider map and source-check expectations. main already consumes proofs synchronously before asynchronous module loading and passes proofs explicitly; architecture.test.js documents sole bootstrap caller main. Remove unused fallback read from bootstrap(proofs) and its import. Missing proofs now fail before side effects rather than re-reading browser URLs. Preserve public profile bypass, callback cleanup, all startup branches, language/preferences and session runtime injection. No other runtime code changed.
- Source-only comparisons: initial-page function body matches baseline after replacing named route IDs with literal values (45 config IDs parsed); lazyFeature implementation byte-identical after move; public-entry matches baseline after normalization of config symbol and registry name. Parsed all baseline auth/workspace policy objects and component bindings against current config/arrays: 45/45 exact ID, durable path, access, layout; 45/45 component/layout mapping (normalize two MFA aliases); 21 baseline auth + 24 workspace become 20 public + 25 private including onboarding. No URL/access/component/layout mismatch. Heading removal intentional, visual parity deferred to S02. Read existing checks without executing or editing. Not compiler, runtime or performance evidence.
- Record 11 additional scoped baseline decisions: App, main, bootstrap, initial-page, routes/index, load (changed); public.routes.js, route-groups, lazy-feature, auth.routes.jsx and workspace.routes.jsx (removed/moved). 14/34 explicit review rows including prior three, 20 pending. Retain location/pages and policy rows pending review of their complete exported-symbol consumers and relocated presentation/verification responsibilities; do not mark those from parity alone. All scoped decisions remain subject to changed-blob/cross-edge re-review in S03–S08. No new tests, CI, dependency or dev ref update. Previous registry blocker remains unresolved, not re-probed; lockfile/build/runtime unverified. S01 WIP.


## S01 checkpoint 19 — Authentication and verification ownership review

- Parent c269bef357221da6b237649337b3847f8cd73f8b, tree f692d4f2c1ce02993bfd4511873467a7b1c1d588. Read baseline 9f40fc0 app/context, four flow providers, flow context/lifecycle/controller, FlowBoundary and flows registry. Compared current providers, contexts, verification owner, authentication slice, layouts, ApplicationProvider/session controller, operation handler and feature hooks (registration, primary login, password recovery, email change, Google), verification-request, EmailSent. Ten scoped baseline decisions recorded (one changed, nine removed/moved); 24/34 cumulative. Retain explicit feature providers and local proof state; no new global abstraction, no Redux credentials. Keep proof-preserving commitRoute, 503 registration handoff, callback consumption and mutation reconciliation. Remaining ten rows include ApplicationProvider/session/operation controllers and routing policies/compose/location/pages/navigation/route action. S02/S03/S04/S05/S08 must revisit cross-edges and actual runtime; source decisions not PASS.
- Correct two concrete source findings: usePrimaryLogin MFA expiry effect had no live route-revision guard. Pass captured revision from AuthenticationProvider, check live page/revision before onExpired; preserve timer/deadline and server authority. This guards superseded route effects, not a full proof/operation race audit. Remove unused message import from provider. EmailSent branch without selected session invoked clearProof immediately after choose(null,continueAccount); choose synchronously invokes onSelect, which clears for this destination and may fall back to signIn. Remove duplicate call and verification import, retain selected-session resend path. No changed request, route, proof wire format, cookie, backend, dependency, tests/CI or dev ref. These are source-reasoned fixes; not reproduced browser incidents. Prior npm registry blocker unresolved, no install/build or registry re-probe in this checkpoint. Unreferenced commits not guaranteed permanent; verify checkpoint before continuing.


## S01 checkpoint 20 — Baseline decision register complete; acceptance not closed

- Parent 266907ef29371e79442f1c23f8a98572846d064d, tree 6fceba96e0035d505dc13e59159a746916de35e7. Read baseline App/session/operation/navigation/route-action implementations, current App/session controller/operation feedback/route compiler/location/pages/navigation/route-action, Redux session/navigation/operation slices, useAction/useAccountScope/useStepUp, presentation/copy and actual Profile, ChangePassword, DeleteAccount, ActiveSessions, MFA and TeamProfile consumer references. Reconcile remaining ten baseline rows using cumulative checkpoint 11–19 evidence plus current implementation. 34/34 recorded scoped file-level decisions, not a certification that every new file/symbol/dependent has passed. One guessed core/i18n/page-copy.js path returned 404; actual owner layouts/PageFrame/copy.js read, no credit for failed lookup. Existing compatibility exports retained pending full graph. No new architecture.
- Correct backToAccount stale render read: use current store selection/profile with existing matchesProfile predicate, same matching predicate already used for browser POP. Remove unused session destructure, stable callback depends on store/navigate rather than rendered session/user. No extra HTTP or state, no changes to cookie, API, routes, backend, dependencies or tests/CI. No benchmark or reproduced browser incident claimed. Preserve mutation reconciliation; pre-selection cleanup retained where timing matters.
- S01 primary baseline decision work recorded; 45/45 route metadata/component parity to original dev from checkpoint 18, scoped 70 View, 21 component, 43 foundation path checks and named imports per earlier checkpoint. These do not certify full source graph, every nonliteral route consumer, new path register, or actual runtime. Acceptance BLOCKED, not PASS and not a completed publication gate. Explicit carry-over: S02 review heading/layout/provider mount/focus and navigation presentation; S03 verify command/operation/session proof scopes, reconciliation and all affected callers; S05 close residual import/export/dynamic references and new-path inventory, lockfile/build/chunks; S08 revalidate final blob set, cross-edges, source decisions and manual startup/deep-link/POP/restart/session flows. Do not mark those as satisfied until evidenced. Advance S02 source work rather than expand S01 architecture; reopen only on concrete finding. Previous npm EAI_AGAIN remains unresolved, not re-probed here; install/lockfile/build/browser not performed. No dev ref update; S09 publication remains prohibited until all mandatory gates close. Unreferenced Git objects not guaranteed permanent; verify checkpoint before next work.


## S02 checkpoint 01 — Consolidate authentication form views

- Parent bdbd80205204cf210ec8e95e0eb68bef8861f3a3, tree 9c74e67bb3f762df5f6079b3c877f1552c3497a9. Begin S02 with S01 acceptance explicitly blocked. Enumerated 23 Content pairs (21 views, 2 layouts) and read seven view pairs (MFA login, registration code, email/password change, account deletion, notifications and profile). Merge two unkeyed authentication-only form pairs with no identified external consumer, not indiscriminately flatten every pair. Account views have additional keyed form lifetime or shared multi-route form semantics; defer until reviewed. Layout pair remains pending.
- MFALogin.jsx owns local factor/code state, validation, deadline, submit, and heading/feedback markup. Replace feedback reader with existing useFeedbackActions; retain busy, verifyFactor, clear failure on factor switch, clear code finally and restart button. RegistrationCode.jsx directly reads registration context, owns form validation/submit and startOver, dispatches existing setEmail action; remove duplicate preventDefault (one remains). Keep provider-owned challenge/code, cooldown, expiry checks, server authority, local Mailpit link and CSS. Existing index.js exports, route bindings, order of heading/feedback/form and AuthLayout RuntimeBoundary keyed by [page,selectionKey,revision] unchanged. No API, cookie, proof, dependency, tests, CI or dev update. No runtime render improvement claimed.
- Read all 19 existing frontend test JS files and three scripts for exact removed Content symbols and source-check references, plus public route bindings and neighboring SignIn/SignUp/RegistrationLink and the two index files; no named reference to removed modules in this scoped inspection. Full module graph outside this scope pending S05; not compiler proof. Four S02 baseline rows recorded (2 changed, 2 removed), 161 pending. CSS and index rows not counted reviewed yet. Prior npm registry failure unresolved; no install/build/runtime executed. S01 acceptance remains blocked, S02 WIP. Unreferenced commit retention not guaranteed; verify next checkpoint.


## S02 checkpoint 02 — Account form and notification view consolidation

- Parent 2ee22039600da3474b291ff5eb571966a6531099, tree f81b5681b2c3a7aefbf2468a2039d0fbf040ab73. Read actual AuthLayout/WorkspaceLayout/RuntimeBoundary; both layouts key the descendant boundary by page/selection/revision (workspace also teamId), and workspace itself by selectionKey. Therefore the inner keys in ChangePassword, DeleteAccount, Profile and Notifications add no independent identity. Merge four view/content pairs; preserve index exports, route component, heading then feedback then form/content, CSS, form draft initialization and cleanup, read-only username and canonical profile response, validation, route action and scoped read/mutation guards. Notifications keeps local IntegrationLogo/IntegrationCard, and scope hook before scoped read; read effect runs after layout effects. No extra state or helper layer. Replace write-only useAuth with direct dispatch in password/deletion views; local email confirmation remains local. Remove 28 forwarded props (7+8+7+6), excluding React key. These are source-level simplifications, not runtime/performance measurements.
- ChangeEmailContent actually reused by ChangeEmail and MailboxChangeEmail (named barrel export), so do not flatten blindly. AccountSettingsContent key includes user.email beyond route/selection identity; keep until separately review lifecycle. Six account pairs inspected plus layout/guard/read hooks, route bindings, four index files and 22 existing test/script files checked for removed Content names; no hits in tests/scripts. Full residual consumer/import scan still pending S05; no claim of exhaustive named export proof. Eight additional baseline decisions, S02 cumulative 12/165; 6 of 23 pairs consolidated, 17 Content files remaining. No dependency/API/schema/cookie/proof/test/CI/dev change. Prior npm registry blocker unresolved, not re-probed; no build/runtime executed. S01 acceptance remains BLOCKED. S02 WIP.


## S02 checkpoint 03 — Security view consolidation

- Parent a82efb031b83cb38ba59fbfe2528f95dcf7ef0f7, tree 5fc227f8a6cb7cca52eee90ae8e87ab12ddd5787. Read six security pairs, actual workspace layout boundary, account read/step-up hooks, shared email form and AccountSettings. Consolidate ActiveSessions, AuthorizedApps, GoogleConnection, MFASettings, MFAEnrollment, MFAManagement into their corresponding route views; remove six Content files and 45 forwarded props (7+7+9+8+6+8, excluding React keys). Keep existing keyed layout boundary, route component identity/index exports, heading/feedback/ReadFailure order, form controls, locale resources and CSS. ActiveSessions keeps snapshot-bound confirmations and read.isReady guards; AuthorizedApps writes draft directly with Redux action; GoogleConnection keeps proof and password cleanup; MFASettings retains capability checks. Enrollment and management keep all local secrets, mounted guards, timers, recovery/uncertain-result screens and callbacks; branch JSX selected locally, no new component boundary. Lazy imports unchanged. No new HTTP requests intentionally introduced; runtime equivalence not verified. Full cross-edge mutation/async review deferred S03/S04, final build S05/S08.
- Read 22 existing test/script files for exact removed Content names, no matches. Source tree and actual changed files checked after commit. Scope not exhaustive module graph, no test modifications or execution. 12 new baseline decisions, cumulative 24/165. 12 of 23 pairs consolidated; 11 Content files remain. Shared ChangeEmailContent and AccountSettingsContent reviewed but not modified in this commit: shared form has two callers, settings key includes email beyond route/session identity. Next address their ownership without removing the email reset condition. Previous registry blocker unresolved; no install/build/runtime; no dependencies, API, cookie, schema, tests/CI or dev update. S01 acceptance remains blocked. Unreferenced commits not guaranteed permanent.


## S02 checkpoint 04 — Explicit account form and email-reset boundary

- Parent fe7cb3c2af53381f1d1e69db61fb22b9b99b1da4, tree 129e478e66d72b80aacc37ba5b0b66ad10ed32d7. AccountSettings had an independent reset key including user.email, so keep a keyed local AccountSettingsPanel inside AccountSettings.jsx. Same identity fields encoded as JSON; no generic Content file, no 13 forwarded props. Panel directly owns read scope, MFA status, membership and export dialog; useAccountScope mounted lifetime now follows the email-keyed panel (old panel reads already reset on that key). Preserve original route transitions, authorization/capability guards, draft initialization and read/retry behavior; no extra network action intentionally added. Redux write-only dispatch replaces useAuth/useAccount draft subscriptions. Local email setter remains separate. Do not claim tested runtime equivalence; S03 must recheck read scopes and stale continuation after email change.
- ChangeEmailContent has actual shared ownership across private ChangeEmail and public MailboxChangeEmail. Rename to ChangeEmailForm.jsx and move shared page/user/candidate/email-draft/busy/back reads into the form. Remove 6 common props and redundant page/session keys (outer layout already resets), keep explicit changeEmail callback, public email authorization/link proof, private stepUp fields/disabled and server feedback. Private and public views remain independent, no eager private step-up import in public form path. Preserve all four route bindings and validation/disabled checks. Remove old named barrel export; public caller directly imports actual file. No duplicate form or new generic abstraction. Prior 22 test/script lexical scan found no old Content references; direct callers and index examined, full module graph still pending.
- Six additional S02 baseline rows; cumulative 30/165. 13 pairs consolidated (12 prior plus AccountSettings); one shared form retained with meaningful name. Nine Content files remain (seven workspace/team views, two layouts). No route ID/path/guard/cookie/proof wire change, no new dependency/tests/CI/dev update. Source checks only, previous npm EAI_AGAIN unresolved and not re-probed; build/lockfile/browser remain blocked. S01 acceptance blocked. Unreferenced commits not guaranteed permanent.


## S02 checkpoint 05 — Teams and personal workspace ownership

- Parent 1d468289905ad69056464a8082681578dcedd7bf. The owner requested continuation after the previous chat limit; created dedicated refactor/req-06 branch at the verified checkpoint to preserve 25 cumulative commits. This changes the old no-ref-update rule only for the isolated working branch. No dev/main integration or release before S09.
- Read TeamPage, TeamRoutes, all six team view/content pairs, their barrels, PersonalWorkspace pair and barrel, actual privateRoutes, WorkspaceLayout and WorkspaceLayoutContent/context, RuntimeBoundary, useAccountScope, Redux hooks and authentication slice. Merge TeamRoutes into TeamPage, retain existing account scope, local revision/read snapshot, abort controller, route-current checks, grant acquisition, scoped write admission, result/error paths and current-team persistence. WorkspaceLayout RuntimeBoundary already resets by page/team/selection/revision; remove duplicate TeamRoutes mount key. Use direct setEmail dispatch instead of subscribing to unused auth draft. Do not move sensitive or route-local state into Redux. Keep WorkspaceContext and local team read state; separate review of layout and S03 runtime remains open. TeamRoutes locale resource name intentionally retained until resource review.
- Co-locate six team forms/panels in the owning route files, remove six Content modules, retain the readiness boundary and exact render-prop contracts, including local load-revision keys for TeamProfile and LeaveTeam, team ID key for TeamMembers. No mechanical flattening into a route that renders before detail exists. PersonalWorkspace owns heading/feedback and existing read/form/command implementation; remove redundant child scope key/forwarding, preserve mount/current and snapshot readiness checks, password/factor cleanup and API payloads. No new dependency, test, CI, backend, API or schema change. No claim of fewer renders or runtime equivalence.
- Scoped lexical inspection: six existing architecture/content/routes/workspace-contract/mutation-contract/account-contract tests and three frontend scripts had no matching removed symbols in inspected scopes (scripts checked TeamRoutes and PersonalWorkspaceContent only). Other existing checks not exhaustively scanned in this checkpoint; full module graph pending S05. Source transformations preserve existing route and barrel exports; final tree/diff verification required before branch advance. Previous npm registry EAI_AGAIN unresolved, no build or browser runtime performed. 18 additional baseline decisions, S02 cumulative 48/165; 20 of 23 pairs consolidated, one shared ChangeEmailForm, two Layout Content pairs remain. S01 acceptance BLOCKED, S02 WIP. Next: layout ownership, component/CSS/resource contracts, and outstanding 117 S02 baseline rows.

- Tree verification caught an initial candidate built from the preceding tree, which would revert S02.04 account changes. Rejected candidate 96854c96ba26fb255996c6fe9310181edf4cd1f7 (not published); restored exact S02.04 account blobs and removed superseded Content paths before rebuilding from the same parent. Only a clean scoped diff may advance the working branch.


## S02 checkpoint 06 — Layout ownership and feedback subscriptions

- Parent 060baeec8ef3dbd38f00988a18910b6ee545aac1, verified previous tree 2ac52b016fb36d9fc57bb7557f9026bfb917213b. Read both layout pairs and barrels, WorkspaceContext, PageFrame and copy/presentation helpers, actual route composition, authentication provider registry and verification owner, useHealth, Redux selectors/hooks and TeamPage. Confirm selected account and route keys remain separate: WorkspaceLayout resets SelectedWorkspace by sessionKey; RuntimeBoundary resets by page/team/selection/revision; AuthLayout uses viewPage/selection/revision and displayPage for presentation. Providers remain outside the keyed route boundary so proof steps do not reset on each view. Preserve local-only health probe, responsive ShowcaseSlot lazy loading, cleanup, footer and markup, inert expiry behavior, route feedback and focus/title logic.
- Move auth shell into AuthLayout.jsx; isolate health probe in local AuthFooter. Merge workspace shell into SelectedWorkspace; local WorkspaceHeader owns search/menu refs/effects and the single document pointerdown listener. Keep team label context, scope, sidebar route metadata and DOM placement. No new global state, API, dependency or generic forwarding shell. Remove both Layout Content modules. PageFeedback now directly selects notice, failure, connection and boolean selected account; no unused serverErrors/expired/profile subscriptions. Source-level dependency reduction only; render count and runtime parity not measured. Keep existing CSS, locale and provider registry for later resource/graph review.
- Checked all 19 existing frontend test files and three frontend scripts for exact removed layout Content names, no hits. Source-only checks, not build/test execution. Nine additional baseline decisions, S02 57/165; all 23 initial View/Content pairs have a disposition (22 consolidated, one shared ChangeEmailForm). Layout CSS, showcase internals, presentation/new-path register and full resource/consumer graph remain pending. Previous npm registry EAI_AGAIN unresolved, not re-probed; build/browser unverified. No test/CI/backend/schema/dependency or dev/main changes. Verify scoped tree diff before working-branch fast-forward. Next S02.07 component and CSS/resource review (108 baseline rows outstanding).


## S02 checkpoint 07 — Authentication view correctness and library evaluation

- Parent fbdffb5e008d592d9403dd1e176ebe20629002f6; tree e610cfcd4e1445e0e39a7eaf489ff5c4b38da092. Review authentication views, shared Google button, scoped CSS/barrels, existing Redux hooks/reducer, useFormValidation, password reset provider/hook, i18n modules, catalogs, preference store and existing content/preferences checks. Concrete S01 regression: SignIn calls setFailure(previous => ...), but Redux action reducer stores payload verbatim (nonserializable function). Add atomic clearFailure(key) reducer/action and use direct dispatch only for invalid_credentials, preserve other errors. Bounded cross-phase correctness fix; S03 must audit all Redux action callers and field error contracts. Direct read/write email selectors in ForgotPassword; direct read-only email and cooldown selectors in RegistrationLink/RecoverySent; canonical route ID in SignInTimeout. Preserve existing provider, server payload, validation, password handling, countdown and navigation. No new authentication state or backend change.
- i18n: directly inspect both JSON trees, 791 leaves each, no missing/extra keys or named-placeholder multiset differences. This is structural parity, not full semantic/usage review. Read core i18n modules and preferences implementation; date formatter now subscribes only to resolved timezone via native useSyncExternalStore, not whole theme/preference snapshot. Keep Intl.DateTimeFormat and existing formatter cache; no change to formatted output. Do not mark i18n/core/catalog baseline rows reviewed yet; full property-selector migration, resource type and dynamic-key ownership/consumers still outstanding. Existing source checks not executed.
- User clarified flexible use of libraries when justified. Reviewed official React useSyncExternalStore (https://react.dev/reference/react/useSyncExternalStore), i18next selector and security docs (https://www.i18next.com/typescript/selector-api and https://www.i18next.com/misc/security-notes), React Hook Form useForm (https://react-hook-form.com/docs/useform), TanStack Form validation (https://tanstack.com/form/latest/docs/framework/react/guides/validation). Current React native immutable locale snapshots meet narrow subscription needs; i18next is a candidate if pluralization/namespaces/translation workflow justify migration, not adopted now because existing single JSON contract and message descriptors must be migrated coherently. Form libraries merit S03 evaluation against controlled/native field contract, server errors, OTP/password lifecycle and cross-route identity; no parallel form runtime. S03/S04 also compare existing RTK Query availability with current scoped read/mutation behavior before introducing additional server-state cache. No performance/security claim from package selection alone; require exact contract, dependency/lockfile and measured evidence. No new packages this checkpoint.
- 19 additional S02 baseline decisions, cumulative 76/165; 89 pending. i18n/react.js touched but not counted as fully reviewed. S03 operation.slice.js changed; no S03 coverage credit. Prior registry EAI_AGAIN remains unresolved, no build/browser/test execution or benchmark. No new test/CI/backend/schema/dependency or dev/main changes. Source review only, S01 acceptance BLOCKED. Next S02.08: resource property selector and semantic catalog/consumer review, then remaining view/CSS and showcase scope.


## S02 checkpoint 08 — JSON-derived resource selector contract

- Parent b25acd582794bba163af33cbda12602e7aa86692, tree 8c3fd3499fc00ccfb9a4871090eeb0650c451221. Inventory candidate source paths from baseline register plus actual Git compare additions/removals/renames. Read implementation modules across layouts, auth/account/security/team/workspace views, components, hooks, app, routes, core, config, Redux and services; read all 19 existing frontend checks and three scripts for lexical resource references (no checks executed). No assumption that default-branch code search reflects this working branch. Full barrel/dynamic module graph and semantic resource consumers still need final review.
- Migrate every identified string-based useResources call in 51 files to property callbacks, add two route/page selectors in PageFrame and split TeamAvatar root selector into existing branch selections. 52 consumer files changed, 78 resulting selector calls verified against canonical English tree, zero absent static branch paths; four dynamic route selections (PageFrame two, SignUp, SignInTimeout) use existing route IDs/copy alias. Config has 46 IDs: 44 route resources, change-email-sent-mailbox intentionally aliases changeEmailSent and public-profile is independent public entry with own account.PublicProfile copy. No changed route, message text, interpolation, session proof, transport or CSS. Keep whole locale snapshot where needed for date/descriptor rendering. No compatibility string overload for useResources; selector returns an existing immutable branch/leaf, never a fresh object or array. Store uses the same readonly JSON-derived type as the hook, cast only at compileResource boundary. No hand-maintained resource key constants. Existing useTranslation/translate descriptor exports retained pending complete dead-export review; not a second useResources implementation.
- Update existing developer-only ui:trace lexical matching from namespace strings to property selectors; retain literal descriptor and route alias tracing. This is not an AST graph or proof every dynamic key is used. Current en/vi unchanged; prior 791/791 structural parity retained. Catalog semantic ownership, duplicates by meaning, unused key evidence and all dynamic consumers are still pending, neither catalog counted reviewed. Continue i18next evaluation only if required capabilities justify replacing existing subsystem; React native external-store mechanism already available, no package or lockfile change.
- Eight scoped core baseline decisions; 30 previously reviewed affected baseline records annotated with selector re-review (no additional coverage credit); remaining inventoried changed paths stay inventoried until semantic review. S02 cumulative 84/165, 81 outstanding. Source candidate 358d1a34e8095b060a65603b65e8ddcbbd2af97a verified 55 modified paths before adding this ledger; final compare must contain precisely those paths plus ledger. No new tests/CI, no backend/schema/dependency change. Direct git checkout unavailable in current container (DNS resolution failed); prior npm EAI_AGAIN not re-probed. No compiler, browser, build or benchmark evidence. S01 acceptance BLOCKED, S02 WIP. Next S02.09: semantic resource ownership and remaining view/CSS review, then showcase and complete S02 gates.


## S02 checkpoint 09 — Semantic email resources and account/security component review

- Parent fa1f6932b22300de22d608438e9de38cd1ff1e42; verified prior tree e74b03b8b4ec7b0cb25a9d2a501ad3faa6e8d723. S02.08 candidate/final source independently compared by blob SHA, all 55 equal; branch confirmed at parent before this checkpoint. Read actual Account email confirmation views, email provider/hook/action consumers, remaining relevant App/auth/security/team/layout consumers, both catalogs and security/shared component call sites. Default-branch search returned no results and was not used as absence proof. Pinned-ref lexical checks across inspected app/action/auth/account/security/layout modules found the six moved keys only in the three confirmation views; full dynamic/catalog graph remains pending. Move six email-specific keys out of app.App into account.EmailVerification, preserve exact values in both locales, preserve shared App navigation labels and distinct public/private actions. No compatibility duplicate. Direct cooldown selector in EmailSent and email-only selector in MailboxEmailSent. No route/provider/proof changes.
- Localize ProfileCover avatar label and recovery-code download header/warning, with explicit accessible group/image roles and code-point initial. Recovery export stays local Blob plaintext, unchanged filename, one-time code content and user acknowledgement; no telemetry or external service. Retain local QR generator, native expired-session dialog, separate account StepUpFields vs team password/factor reauthentication, lazy account export dialog and public-profile URL guards. Compare CSS selectors to owning JSX; no global CSS reorganization. Catalogs now 793 leaves each, exact key and placeholder parity, six relocated keys and two new localized strings. No catalog-wide semantic/unused-key acceptance yet; both catalog baseline rows remain INVENTORIED.
- 27 additional baseline decisions; S02 111/165, 54 remaining. Review of previously touched source is not runtime acceptance. No dependency, backend, schema, test or CI changes. Source-only checks; no compiler, browser, assistive technology, build or runtime evidence. Earlier npm EAI_AGAIN not re-probed. S01 remains BLOCKED; S02 WIP. Next S02.10 — remaining view barrels, CSS and responsive showcase, semantic catalog closure and dependency graph handoff.


## S02 checkpoint 10 — Signup preview accessibility and responsive CSS

- Parent ba41083dd4bcc5aa2bea6a7126f17db431415248; tree 4fb71ed3ddae79cc0c9ded6af47367db5a96fa3f. Inspect ProductShowcase SVG scene/catalog, WAAPI controller, CSS, AuthLayout responsive ResizeObserver/lazy entry, PageFrame and WorkspaceLayout styles/consumers; eight auth/team view CSS pairs, existing architecture/content/build checks as read-only references. Reviewed W3C WCAG 2.2.2 Pause Stop Hide (https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html), WAI carousel guidance (https://www.w3.org/WAI/tutorials/carousels/animations/) and MDN WAAPI finish/pause behavior (https://developer.mozilla.org/en-US/docs/Web/API/Animation/finish_event). Existing preview rotates indefinitely and temporary caption inspection alone is not a persistent stop control. Add visible localized stop/start Button before stage; stopped intent persists while mounted across selection/visibility/focus, static completed scene retains manual selection. Restart starts a fresh full interval; caption inspection remains temporary, existing responsive lazy load, reduced-motion fallback and blocked state remain. Live region uses autoplay intent. Do not claim full APG/WCAG compliance or verified assistive technology behavior.
- Keep one WAAPI progress clock, not a new setInterval/requestAnimationFrame loop or library. Stop immediately detaches finish handler and pauses; layout effect cancels on autoplay disable; stale animation finish guard and observer/listener cleanup retained. IntersectionObserver-supported initial state waits for first viewport entry instead of assuming visible. No changes to authentication/session/transport/data/CSS outside preview; no external image or animation assets. New catalog leaves stopRotation/startRotation; 795 per locale, no missing/extra key or placeholder mismatch, no unrelated resource changes. Catalog semantic closure still pending.
- 15 additional scoped baseline decisions, S02 126/165 (39 remaining). Read 18 remaining index entries in first batch; connector call-limit interrupted second batch, do not count them reviewed yet except Showcase index whose lazy consumer was verified. No tests/CI/dependencies added, no backend/schema changes. Source and diff checks only; no compiler/browser, animation profiling, keyboard/assistive technology verification, or build. Prior npm registry EAI_AGAIN not re-probed. S01 remains BLOCKED, S02 WIP. Next S02.11 — remaining 37 index exports including i18n plus two catalogs; verify actual consumers and semantic key ownership, then S02 closure/hand-off.


## S02 checkpoint 11 — View export closure and obsolete resource ownership

- Parent e2a3e73daa93e9c3f770b161bf9f4f13fdf9a197; previous tree d30ee1e10382f5c1f511ae778f5e7388c3f2450d. Read all 37 outstanding index files and their static/dynamic route or local consumers (36 view barrels retained; i18n public export changed). Construct current frontend inventory from baseline register plus exact Git compare added/removed/renamed paths. Pinned-ref lexical scan of 199 non-index source/check modules, 71 index modules and six frontend tooling/dev/config scripts, excluding vendored files; prior reviewed direct export and remaining barrel inspections included. Hits for TeamRoutes/Workspaces/useTranslation limited to TeamPage two references, PersonalWorkspace one reference, i18n react implementation/index export. No external/default-branch search used as absence proof. No dynamic copy indexing in PersonalWorkspace; 16 distinct copy members from original 40 leaves. Rename workspaces.Workspaces to workspaces.PersonalWorkspace and remove 24 unused former team/workspace keys; rename teams.TeamRoutes to teams.TeamPage and migrate loadFailed descriptor. No data/API/route or permission change; existing feedback remains serializable. Remove unused useTranslation implementation/export; retain translate and renderMessage for dynamic descriptor/error codes and notification labels. No compatibility alias or parallel hook. Re-read affected baseline decisions without double counting.
- Catalog analysis before change: 795 leaves/locale, 19 namespaces, 75 identical bilingual text groups containing 186 leaves (including empty subtitles). Identical words are candidates, not proof of equivalent purpose. Retain route title vs action label, UI error vs server code, and mock showcase copy where meaning/lifecycle differs. Narrow deletion proof is only the former Workspaces branch; removed keys: username_or_email, confirm, team_access_expires, revoke_my_team_sessions, make, remove_member, transfer_ownership, invite_a_registered_account, role, viewer, editor, invite_member, pending_invitations, cancel_invitation, leave_workspace, leave_team, transfer_workspace_ownership, you_will_become_an_editor, end_all_your_sessions_for, remove_this_member, leave_this_workspace, leave_this_team, revoke_your_access_to_this, confirmTransfer. All 16 retained values, TeamPage keys and unrelated strings unchanged. 771 leaves per locale, no missing/extra keys or placeholder mismatch. Remaining semantic catalog-wide ownership and dynamic-reference review not complete; neither catalog marked reviewed. Existing content.test.js expects a route resource for every pages ID but pageCopyKey intentionally aliases change-email-sent-mailbox to changeEmailSent (source evidence, check not run). Do not duplicate the resource or modify/weaken existing check to claim acceptance. Record unresolved check-contract discrepancy for explicit S02 gate reconciliation.
- 37 additional baseline decisions, S02 163/165, two catalogs outstanding. No new dependency/test/CI/backend/schema change. Build, IDE type inference and runtime remain unverified, previous npm registry blocker not re-probed. S01 acceptance BLOCKED. S02 WIP; next S02.12: catalog semantic closure and route-copy check contract reconciliation; do not mark runtime accepted. S03 follows source closure with existing Redux Toolkit/RTK Query and form/validation research.
