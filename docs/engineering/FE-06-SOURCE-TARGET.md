# FE-06 — Target frontend architecture and source organization

Status: TWO TARGETS / IMPLEMENTATION OPEN; R01 reopened for source-organization alignment. Frontend only, branch dev. Corrects the previous path-by-path proposal at ae3f2d7e60bf9429b2f60eedbce544887f8567a3. The selected architecture and source-structure models are the normative target. The old 331-file inventory is baseline evidence, not the destination architecture. See [technology decisions](FE-06-FRONTEND-ARCHITECTURE.md) and [execution tracker](../tasks/FE-06-ARCHITECTURE-AND-LIBRARIES.md).

## 1. Target architecture

Keep the recognizable layered organization from the selected "Kiến trúc frontend mục tiêu" model: organize by technical responsibility at the top level, then by domain or cohesive React module within each layer. Do not reproduce the current file graph with new extensions. TypeScript, React Router, Redux Toolkit/RTK Query, React Hook Form and Zod are the target foundations; Fetch, CSS Modules and shared tokens are retained. i18next and UI library pilots remain conditional. Each responsibility has one owner.

| Folder | Target responsibility | Boundary |
|---|---|---|
| app/ | Startup and application composition | No unrelated screen-specific actions, forms or scattered helpers |
| config/ | Declarative application configuration | No React presentation or network calls |
| routes/ | Explicit public/private route declarations and router integration | Direct component/layout references; no headings, form state or business actions in route declarations |
| layouts/ | AuthLayout, WorkspaceLayout and shared shell | Presentation and placement; no duplicated business logic |
| views/ | Route screens grouped by domain | Screen composition and domain-local behavior; no independent transport implementation |
| components/ | Shared UI and genuinely reusable domain components | Native props/ref, consistent variants; UI primitives do not import business APIs/session state |
| redux/ | Shared client state and ordinary server state | Slices, typed hooks and RTK Query endpoints; no duplicate caches or form/proof drafts |
| schemas/ | Canonical runtime validation and inferred types | Zod owns schema, no parallel type/validator/decoder for the same contract |
| services/ | Explicit API operations not owned by RTK Query | No permanent wrapper repeating an RTK Query endpoint |
| hooks/ | Reusable React hooks across features | Not a dumping ground for pure functions or feature-only logic |
| core/ | Technical infrastructure and invariants | Secure HTTP, session metadata and proof handling; no views, route rendering or feature API imports |
| styles/ | Shared styles, theme and tokens | Component-specific CSS stays with the component |
| resources/lang/ | Language resources | One EN/VI catalog owner, no parallel translation dictionaries |

## 2. Target source structure

The following tree combines the two selected models ("Kiến trúc frontend mục tiêu" and "Cấu trúc source mục tiêu"). It is the target for organizing the complete application source, not a list of all existing screens and their current implementation files. Only representative files are shown for repeated module patterns. All existing product capabilities must be migrated into these owners. Actual leaf files are created only where they have a demonstrated responsibility.

```text
frontend/
├── resources/
│   └── lang/
│       ├── en.json
│       └── vi.json
├── src/
│   ├── app/
│   ├── config/
│   │   ├── routes.config.ts
│   │   └── http.config.ts
│   ├── routes/
│   │   ├── public.routes.ts
│   │   ├── private.routes.ts
│   │   ├── AppRoutes.tsx
│   │   └── index.ts
│   ├── layouts/
│   │   ├── AuthLayout/
│   │   │   ├── AuthLayout.tsx
│   │   │   ├── AuthLayout.module.css
│   │   │   └── index.ts
│   │   └── WorkspaceLayout/
│   │       ├── WorkspaceLayout.tsx
│   │       ├── WorkspaceLayout.module.css
│   │       └── index.ts
│   ├── views/
│   │   ├── auth/
│   │   │   └── SignIn/
│   │   │       ├── SignIn.tsx
│   │   │       ├── SignIn.module.css
│   │   │       └── index.ts
│   │   ├── account/
│   │   ├── security/
│   │   ├── teams/
│   │   └── workspaces/
│   ├── components/
│   │   ├── ui/
│   │   │   └── Button/
│   │   │       ├── Button.tsx
│   │   │       ├── Button.module.css
│   │   │       └── index.ts
│   │   ├── security/
│   │   └── team/
│   ├── redux/
│   │   ├── api/
│   │   ├── slices/
│   │   ├── store.ts
│   │   └── hooks.ts
│   ├── schemas/
│   │   ├── auth.schema.ts
│   │   └── account.schema.ts
│   ├── services/
│   │   ├── authService.ts
│   │   └── accountService.ts
│   ├── hooks/
│   ├── core/
│   │   ├── http/
│   │   ├── session/
│   │   └── security/
│   ├── styles/
│   ├── App.tsx
│   └── main.tsx
├── tsconfig.json
├── vite.config.ts
├── eslint.config.js
├── .prettierrc
├── package.json
└── package-lock.json
```

AppRoutes.tsx is the explicit rendering owner, separate from the declaration-only route files and index.ts. Existing supporting files such as index.html, README.md, build scripts, existing checks, vendor/license assets and development showcase are retained or deliberately migrated as tooling; they are not application architecture layers. Do not delete a supported screen or capability because its individual path is not illustrated. Do not create empty directories, empty indexes, unused CSS or speculative service/schema files merely to match a tree. Services and schemas shown are examples; if RTK Query owns an endpoint, eliminate the corresponding redundant service method. Additional domain directories are admitted only for actual functionality. No parallel features/modules/managers/policies/flows/helpers hierarchy.

## 3. File and module conventions

| Role | Required pattern |
|---|---|
| Technical/domain directory | lowercase |
| React module directory and principal component | PascalCase; Component.tsx |
| React hook without JSX | useCamelCase.ts |
| Pure function module | descriptive camelCase.ts |
| Service | camelCaseService.ts |
| Redux slice | domain.slice.ts |
| RTK Query endpoints | domain.api.ts |
| Runtime schema | domain.schema.ts |
| Context | domain.context.ts |
| Config/constants | domain.config.ts / domain.constants.ts |
| Local styles | Component.module.css |
| Deliberate public entry | index.ts, re-export only |

Use .tsx only when the module actually contains JSX; .ts otherwise. TypeScript is the final application language, JS/JSX are transitional only; tooling and vendor exceptions remain explicit. No file per function or index per directory by default. A component directory is appropriate for a cohesive module with its own styling, private logic or meaningful public interface. Keep private helpers in their owner unless independent reuse justifies extraction. No generic names such as copy, load, context, helper or utils without a clearly bounded responsibility. Default export for principal route view/layout; named exports for hooks and reusable public contracts. Prefer ~/ across src after IDE/bundler/compiler resolution is established, relative imports within a module and Node-tooling exceptions as needed.

Within a component use consistent import groups, hooks/state, derived values, handlers and render; preserve hook ordering. Use ESLint/Prettier and strict TypeScript to enforce consistency without blanket suppressions. No duplicate types inferred from Zod, unnecessary factories, classes or prop-forwarding wrappers.

## 4. Route and code usage standard

Route definitions remain declarative, with direct imports in the Lumi CT style (illustration of the target; actual path is derived from the canonical route config and must retain current route IDs and URLs):

```ts
import AuthLayout from '~/layouts/AuthLayout';
import SignIn from '~/views/auth/SignIn';
import { routePublic } from '~/config/routes.config';

export const publicRoutes = [
    {
        path: routePublic.signIn.renderPath,
        component: SignIn,
        layout: AuthLayout,
    },
];
```

The binding uses the original requested `path`, `component`, `layout` syntax. `path` references the canonical configuration renderPath; the renderer resolves the matching configuration definition within its collection, obtaining its id and access without a duplicated declaration. The configuration owns the durable browser path separately from the internal render path. App/router rendering is separate from route declarations. Preserve browser history, session confirmation, proof routes and justified lazy loading boundaries. Avoid hidden navigation and a second router/state owner.

Ordinary server state belongs to RTK Query; fresh authentication and proof verification do not rely on cache. Forms use RHF with Zod where migrated, not parallel local form engines. Keep native Fetch security invariants; never replace domain authorization with frontend guards.

## 5. Architecture acceptance requirements

| Requirement | Acceptance |
|---|---|
| ARC-01/10 | Every actual application path follows the selected role/naming convention or documented exception |
| ARC-03/11/15 | Every file fits an owner in the target architecture and has a coherent responsibility |
| ARC-02/14/17/18 | Public exports have callers; direct imports and IDE traceability work; no unintended cycles |
| ARC-04 | Route definitions, rendering and config are separate coherent responsibilities; one navigation authority |
| ARC-05/13 | Views, layouts, components and feature-local logic have clear business boundaries |
| ARC-06/19 | Displaced custom code, wrappers, duplicate entry files and empty directories are removed |
| ARC-07/12 | Compiler, lint, format and internal code organization are consistent |
| ARC-08/16, TS-01–12 | Incremental strict TypeScript migration with canonical schema/types; no final duplicated JS/TS implementation |
| LIB-01–09 | Library adoption replaces actual infrastructure with demonstrated value and preserves security/behavior |
| ARC-09 | Current architecture documentation describes the resulting source accurately |

## 6. Source inventory is separate from target

The previous 331-path map can be inspected at [historical inventory/provisional mapping](https://github.com/datvtph41107/bdspro_v2/blob/ae3f2d7e60bf9429b2f60eedbce544887f8567a3/docs/engineering/FE-06-SOURCE-TARGET.md). It is NOT a prescribed migration destination. Do not mechanically keep old folders or file names to satisfy that map. During each checkpoint, record the existing paths inspected, actual keep/move/merge/replace/remove decisions, caller changes and the resulting commit. Reconcile the baseline inventory at closure against the actual source, with explicit reasons for retained exceptions and additional modules.

Start with FE-06.01 Foundation and follow the execution tracker. No runtime migration has yet been performed by this document change; no build, typecheck or runtime acceptance is claimed.

## Active implementation sessions

See [FE-06 rebaseline](FE-06-REBASELINE.md). The selected architecture remains normative; the execution order is now problem-oriented rather than a file-extension migration.


## 7. Two-target alignment — normative implementation standard

The selected Source Organization and Technical Architecture models are both mandatory, not alternative workstreams. R00–R09 are delivery sessions; no extra target or parallel requirement ledger. Each checkpoint must identify the actual paths inspected, proposed destination and owner, Keep/Move/Merge/Replace/Remove decision, caller synchronization, library/native comparison as applicable, and resulting source. Do not count extension changes, moving an unchanged orchestration layer, or a new wrapper as architectural closure.

The baseline reconstructed from the historical inventory and Git compare at f0e74b2b907196601fb2466160e607cb00406668 has 343 frontend paths (218 changed relative to the historical inventory baseline), including CSS, entries, tests and tooling. It is not an independently verified recursive tree. package-lock.json is absent at that commit. Preserve existing tests/tooling; do not fabricate a lockfile.

### Destination ownership by layer

| Owner | Required target and file decisions |
| --- | --- |
| config/ | routes.config.ts, route.constants.ts (or merge if cohesion warrants), http.config.ts, session.config.ts, runtime.config.ts. Route definitions and derived static metadata belong here, without React imports. |
| routes/ | public.routes.ts, private.routes.ts, route.types.ts, AppRoutes.tsx, index.ts are the main contract. Retain PublicRoutes.tsx/PrivateRoutes.tsx only for separate lazy collection entries. RouteRenderer.tsx owns typed native route compilation, guards and rendering. URL matching, path generation and navigation normalization belong to location.ts. Navigation context/hook and explicit module preload must justify their respective responsibilities; keep public profile isolation. Rename vague names only alongside ownership work. No route headings/forms/actions in declarations. |
| app/ | Startup bootstrap and initial page, ApplicationProvider composition, application-wide session runtime/controller and operation feedback. Name application and authentication contexts by owner. Reconcile scoped auth providers and proof lifetime before changing their boundaries; move session lifecycle hook from generic hooks when migrated. Remove app/actions as a mandatory layer; move auth/account/security action logic into the actual domain owner or remove forwarding wrappers. |
| layouts/ | AuthLayout, WorkspaceLayout, PageFrame: PascalCase TSX + owned CSS + deliberate index.ts. Keep responsive showcase as AuthLayout-local feature; review workspace context and PageFrame copy helper, remove duplicated query/server state and vague helper names. |
| views/auth/ | ContinueAccount, SignIn, SignInTimeout, SignUp, ForgotPassword, ResetPassword, RecoverySent, RegistrationCode, RegistrationLink, RegistrationVerified, MFALogin, ReturnToSignIn, Loading, local GoogleSignInButton. Move auth-specific hooks/actions to actual proof/provider or view owner. |
| views/account/ | AccountSettings, Profile, PublicProfile, ChangePassword, ChangeEmail, DeleteAccount, EmailMailboxSent, EmailSent, MailboxChangeEmail, MailboxEmailSent, Notifications. Evaluate Onboarding as distinct view only with independent contract and shared form primitives. AccountData, AccountDataDialog and ProfileCover belong to account-local components when not independent routes. |
| views/security/ | ActiveSessions, AuthorizedApps, GoogleConnection, MFAEnrollment, MFAManagement, MFASettings; local AuthenticatorQR, RecoveryCodes, SessionExpiredDialog, StepUpFields. Keep fresh verification and credential/proof handling outside cache. |
| views/teams/, views/workspaces/ | TeamList, CreateTeam, TeamProfile, TeamMembers, TeamAccess, LeaveTeam, local TeamReauthentication and PersonalWorkspace. Review TeamPage's reads/mutations/layout responsibilities; move ordinary reads into RTK Query before deciding its remaining UI owner. |
| components/ | Native Button/Input/Checkbox/Radio/Select/Textarea/Form/Anchor, composed InputField/FormActions/Dialog/ConfirmDialog/Breadcrumb/PageHeading/LoadingIndicator/ReadFailure/RuntimeBoundary/Settings, shared domain security/FactorField and NewPasswordField, team/TeamAvatar, preferences/LanguageSetting and RegionalSettings. Keep cohesive modules, CSS and index.ts; no native control wrappers with a second event model. Evaluate Radix/Lucide on concrete usage. |
| redux/ | store.ts, hooks.ts, session/authentication/navigation/operation.slice.ts, api/baseApi.ts and notification.api.ts. Evaluate account/session/workspace ordinary read endpoints under same API, not a second server-state library. No duplicate context snapshots, proof/credential or form data in Redux. |
| services/ | authService, accountService, sessionService, workspaceService, mfaService, notificationService, publicProfileService; retain operations with distinct non-query responsibilities and remove corresponding methods when replaced by RTK Query. No repository/manager layer. |
| schemas/ | auth/account/session/mfa/workspace/notification/publicProfile.schema.ts; canonical Zod contracts and inference. Input and output schemas are distinct when contracts differ. Replace form rule engines and obsolete decoders, preserve limits and identity checks. |
| hooks/ | Cross-feature React hooks only. Review useAction/useAccountScope/useRouteAction/useMountedRef/useCountdown; replace ordinary useScopedRead/useAccountRead with RTK Query where justified, remove useFormValidation after RHF migration. Move useSessionRuntime to app; usePrimaryLogin/useRegistration/usePasswordRecovery/useEmailChange/useGoogleConnection to actual auth owner; useHealth to its feature if local; review useMFAStatus/useStepUp separately for freshness. Move verification-request.js pure capture logic to verification owner. |
| core/ | HTTP, session, security, i18n, preferences, browser, shared validation text utilities. Evaluate Fetch/Ky/Axios/fetchBaseQuery/OpenAPI against existing invariants; no second transport. Move domain rules to schemas, preserve shared Unicode/ID invariants; review error mapping owner. Evaluate i18next without duplicate runtime. |
| styles/, resources/lang/ | Keep existing global/tokens/utilities/theme CSS and one EN/VI catalog. Local CSS stays with React module. |
| entry/tooling | main.tsx, App.tsx, index.html, existing scripts/dev showcase/vendor/tests, strict TS, ESLint/Prettier/Vite and real npm lockfile. Keep Node-import resolution and existing check compatibility; no fabricated diagnostics or lock. |

File trees describe owners and destination conventions, not a mandate for empty files. Do not create a per-view hook/form/service or split a cohesive component just to fill the tree. Preserve application behavior and actual supported screens. R01-A–F are implementation history, not completion of both targets. R01 remains open until its remaining file organization and caller decisions are delivered; R03/R09 may remove lifecycle-only modules if their actual replacements are complete. Code-first: no new tests, no test/build/typecheck execution, no CI or manual Actions; runtime acceptance is deferred.

R01-H implements the typed configuration/location/navigation-context destinations listed above. See the execution tracker for remaining routing boundaries; this does not close both targets.

R01-I: the routing directory is TypeScript-only at source level; routeModules.ts, deferredViews.ts, publicEntry.ts, RouteOutlet.tsx and main.tsx are the delivered destinations. The separate lazy entry files remain documented exceptions to the minimal declaration/render tree; no eager barrel export of both route collections. Application lifecycle complexity remains subject to R03/R09 review. See the tracker for source versus runtime acceptance.

R02-A: retain the five-file HTTP owner structure for research; api.ts now exposes only public GET/POST, issuance POST and selected-session GET/POST/PUT/DELETE, with one internal dispatch to request.ts. No generic all-method public client or unused PATCH contract. See the R02-A inventory in FE-06-REBASELINE.md before selecting replacements; source-only checkpoint, no runtime acceptance.

R02-B decision: retain Native Fetch + the single existing RTK Query baseQuery adapter; no Axios, Ky or parallel fetchBaseQuery transport. The five HTTP files remain the current owner structure pending R02-C/D responsibility review. OpenAPI generation depends on an authoritative backend contract at R02-E. See FE-06-REBASELINE.md for comparison and source evidence.

R02-C: keep the existing five HTTP modules with distinct owners. api.ts exposes ApiPath and config-derived IssuancePath; transport.ts owns HttpMethod and runtime method/issuance/session admission; request.ts remains the only Fetch implementation. Dynamic service paths and RTK Query use the shared client contract. No added abstraction or file; runtime acceptance remains open.

R02-D: error.ts now owns canonical code/status projection consumed by baseApi and i18n, while request.ts owns composed-signal cancellation normalization. Preserve local ApiError body for scoped operations; Redux receives only code/status. No additional error wrapper or transport file. Runtime verification remains open.

R02-E1: canonical registration response parsing lives in schemas/auth.schema.ts and authService.ts; the registration hook consumes validated timing, with explicit validated 503 proof delivery handling. No generated API files until authoritative backend spec is established. Backend source inspection is partial; other domain wire contracts remain open at R02-E2.

R02-E2: WorkspaceList/WorkspaceDetail types and explicit SQL-backed projections are in workspace.schema.ts. Shared MFA proof validation remains in core/security/mfaLogin.ts, referenced by auth.schema.ts; browser binding stays in the active login owner. Other domain checks are targeted, not full contract closure. No generated OpenAPI or parallel transport.

R02-F1: redux/api/session.api.ts owns ordinary active-session list reads; the former sessionService.sessions method is removed. Existing baseApi.ts owns shared SessionQuery arguments and transport, notification.api.ts reuses that contract. ActiveSessions uses a generated hook; requestId and exact scope guard sensitive commands. Fresh session verification/revocation remain explicit services. Runtime and complete caller audit deferred.

R02-F2a: redux/api/account.api.ts owns ordinary security-history reads; AccountData uses its generated hook with the parent route/session scope and user ID. The old accountService.securityHistory method and dialog-local custom fetch snapshot are removed. SQL-backed export stays explicit with existing document preservation, fresh-sign-in requirements and account identity check. Workspace migration and full caller audit remain open.

R02-F2b: redux/api/workspace.api.ts is the sole ordinary workspace-list endpoint; hooks/useWorkspaceList.ts shares scope and exact request guards among AccountSettings, PersonalWorkspace and TeamPage without duplicating server state. Remove workspaceService.workspaces. Explicit team grant/detail and personal detail/security reads remain separate for their freshness and admission requirements; no cached authorization. Full caller audit and runtime acceptance remain open.

R02-G1: hooks/useQuerySessionReconciliation.ts replaces four duplicated invalid-session effects with exact live failed-request checks. Notifications retains explicit mutation/acknowledgement ownership. LeaveTeam and TeamMembers consume canonical fresh MFA read fields. Retain useAccountRead for current fresh-status/AuthorizedApps callers. Full caller audit remains open at R02-G2.

R02-G2a: usePasswordRecovery owns a receipt scoped to proof/attempt/route revision, not an unqualified reusable validation boolean. Auth/account decoders reject additional mixed issuance fields. Shared query reconciliation cancels deferred effects on cleanup. No source target layer changes; full caller audit remains open.

R02-G2b: audited 288 non-vendored JS/TS/MJS source/script paths in bounded batches; remove unused accountService.me/profile and their decoder wrappers, keep restoreProfile as the live account restoration/read contract. Correct LanguageSetting stale .js import. Synchronize EN/VI error messages for confirmed missing server/local statuses. R02 source checkpoint complete for audited scope; runtime and later source target acceptance remain open. R03 next.

R03-A: keep four Redux slices, baseApi, React Router history and command-only contexts. Session/profile admission uses the originating restoreRevision at reducer and runtime boundaries; useAccountScope includes it in its guard and query scope. No mirrored session or proof owner. R03-B–E continue lifecycle/caller cleanup; runtime acceptance remains open.

R03-B1: operation feedback and shared verification capture use existing Redux restoreRevision plus route/proof identity. Auth providers supply the originating revisions; password reset receipts and MFA proof consumption remain local. Existing exclusive operation ownership unchanged. R03-B2 remains open.

R03-B2: keep exclusive operation in Redux/useAction; bind user session transitions to route/restore identity, separate confirmed mutation reconciliation from navigation, scope MFA management to the originating view, and prevent consumed reset proof reuse. R03-C next; no new layer or dependency. Runtime acceptance remains open.

R03-C1: keep sessionConfig cadence, sessionService endpoint/decoder ownership, sessionRuntime browser lifecycle, useSessionRuntime React/Redux bridge, and session.slice canonical metadata plus key/outcome receipts. No additional transport/state engine. See R03-C1 in FE-06-REBASELINE for evidence and manual debug trace.


## R01-J — routing ownership reset (R0 architecture correction)

Baseline: `85bf32dd674b0ed6a4b1096d9840612dcbbdc6fc`. This section supersedes the destination interpretation in §4 and §7 that treats the durable/internal render-path split and Redux navigation as a permanent requirement. Existing behavior is a migration constraint, not the architecture target. ARC-04 is reopened; R03 lifecycle work remains a dependency.

### Evidence and decision

- AppRoutes selects a collection from Redux; RouteRenderer calls useRoutes with a synthesized path; useRouteNavigation dispatches a Redux page and updates browser history. Its browser listener only reconciles POP. Thus native Link/useNavigate PUSH is not currently an independent navigation contract. A second authority for ordinary URLs is not a requirement of React Router.
- RouteRenderer previously invoked session choose from RequireGuest. AuthLayout and WorkspaceLayout each constructed visit reset keys and mounted a proof-aware RouteOutlet. These are session and visit lifecycle concerns, not layout or URL matching.
- React Router declarative mode provides nested layout routes, Outlet, URL matching and params: https://reactrouter.com/start/declarative/routing ; https://reactrouter.com/start/declarative/navigating . Redux guidance recommends minimal stored state and deriving values, with ordinary form state kept locally: https://redux.js.org/style-guide/ . Retain existing packages; no replacement framework.

### Normative destination

main → App (startup/providers) → AppRoutes (native router) → access guard (read state) → Layout (native Outlet) → View (business composition). UI components have native props and no transport/session/navigation imports. Views own local workflow state; feature-local providers preserve it across steps where needed. React Router owns ordinary URL, params, history and matching. Redux owns shared session/application state; RTK Query owns ordinary server data. Proofs remain ephemeral, outside Redux, history, URLs, logs and persisted storage, except inbound proof links which must be consumed and scrubbed synchronously before asynchronous startup. Backend authorization remains authoritative. Session/account mutations and stale-response admission retain originating identity/visit scope, without a permanent global second page state.

Retain explicit publicRoutes/privateRoutes path/component/layout declarations and direct imports. Preserve independent lazy public/private and public-profile boundaries where the chunk graph warrants them. Config ultimately declares stable browser paths rather than feature state; temporary screens belong to their feature unless a real navigable URL is needed. Shared layouts persist across sibling routes. No new generic navigation/manager/flow layer.

### J1 implementation

RouteRenderer now renders read-only session/guest guards and uses a native pathless child route with PageVisitBoundary. Both layouts render Outlet; one app boundary owns reset keys and proof-provider lifetime. Remove routes/RouteOutlet.tsx instead of leaving a compatibility export. Session controller owns guest-selection reconciliation with live route, revision, restore revision and selected record checks; remembered cookies are not cleared by guest admission. No route ID, URL, backend endpoint, provider mapping, dependency or lazy entry intentionally changed. PageVisitBoundary and legacy navigation remain transitional, not final closure. See the existing FE-06 task tracker R01-J for acceptance.

R03-C2: session.config.ts owns candidateConcurrency (initial 4 per batch); core/session/sessionRuntime.ts owns batch admission, monitor lifetime and activity; sessionStorage.ts filters shared storage notifications; useSessionRuntime.js supplies lifecycle/route/restore guards. Preserve R01-J1 changes. No queue framework; runtime acceptance open.


## R02-H — ordinary read cache identity and request lifecycle (R0 evidence)

Baseline `bcd3c921dc3b93808bc1be52a4f0a984a7eb112a`. User observed GET /api/v1/me/workspaces, /me/sessions and /me/notification-preferences when switching pages. First reads are valid; repeated visits to the same data should not independently force a request. Source evidence: baseApi keepUnusedDataFor=0, three subscribers set refetchOnMountOrArgChange=true, useAccountScope.key contains route revision, and useWorkspaceList included local visit in arguments. RTK Query therefore could not share completed entries across visits. See https://redux-toolkit.js.org/rtk-query/usage/cache-behavior and https://redux-toolkit.js.org/rtk-query/usage/automated-refetching.

Decision: ordinary reads use sessionId plus cacheKey (restore revision + exact session identity), not route revision or local list visit. The existing visit key/current guards remain for UI continuations and sensitive reads; do not treat display data as authorization. Retain cache for 60 seconds after last subscriber leaves for workspace/session-list/notification display queries only. Revalidate on new subscription when last successful fetch is older than 30/15/60 seconds respectively; these are initial engineering settings, not measured optimal values or automatic polling intervals. Security history and fresh profile/session/OTP/MFA/step-up/team grant/detail reads remain unchanged. Existing store resetApiState on session selection remains; restore identity additionally isolates data. No persistence, new transport, dependency, or backend change.

Use native RTK Query session-ID tags: Workspaces, Sessions, NotificationPreferences. Workspace create/change/leave/delete/invitation/revoke commands invalidate affected list, including an ambiguous acknowledgement; preserve explicit detail refresh. Session revocation invalidates the list; notification writes use validated full acknowledgement for the current cache and invalidate if acknowledgement cannot safely be applied. Manual refresh stays explicit. Do not replay a mutation after a lost acknowledgement. Other-tab/external data changes can be stale until revalidation or explicit refresh; session monitor remains independent.

Manual acceptance (not executed): from a fresh selected session, open Account → Active Sessions → Notifications → Account → Active Sessions → Notifications, second visits within 15s of respective initial successful responses and no mutation: at most one GET per listed endpoint (3 instead of 6; exclude unrelated reads, /ready, session monitor). Wait past freshness, revisit: one revalidation of that endpoint. Manual refresh: one GET. Switch account: no data from old identity, fresh query; logout resets cache. Workspace create/rename/delete/leave/invite/revoke: subsequent list reflects server result; notification save uses acknowledgement without redundant GET; revoke session refreshes session list. Verify stale continuations and lost acknowledgement, retry, concurrent subscription dedup, and server authorization. No tests/CI/build/runtime executed. Source checkpoint only; routing R01-J remains open. /ready is development AuthFooter mount; /auth/session polling/focus/invalidation is intentional (60s poll), not ordinary cached data. Do not suppress server logs or disable session verification to reduce request counts.

R03-D1: membership cache stays session-scoped in RTK Query; remove obsolete visit parameter/counter; layout owns only team display labels with route revision, TeamPage owns fresh detail/grant, member confirmation tied to exact detail; reset API cache on changed restore revision. No new layer. R03-D2 remains open.


## R02-H2 — remove implicit diagnostics and residual visit coupling

Baseline `af3e8e1fbe96011a54bf6acc5ca77d0d5a686be6`. Evidence: AuthFooter calls useHealth(localMailbox); the previous effect issued GET /ready every enabled mount, even though local diagnostics are not authentication evidence. Make the existing local-only footer's backend check an explicit button with a status result and synchronous in-flight admission; abort on unmount, no automatic request on mount or retry. Preserve Mailpit link and EN/VI copy; no production readiness UI or backend endpoint changes. The existing hook remains the only diagnostic command owner; no provider, polling or global cache added.

R02-H left useWorkspaceList's visit parameter in the memo dependencies although the cache identity no longer includes it. Remove that parameter and its TeamPage and PersonalWorkspace caller state; keep TeamPage's local detail revision and the hook's committed args/current/requestId guards. Explicit refresh continues to refetch; after personal detail closes the same session-scoped list is reusable unless invalidated or stale. Expose TeamPage's refresh as a no-argument callback so a DOM event is not accidentally treated as the internal readList boolean. Session revocation invalidates the affected session-list tag after the server acknowledgement, before awaiting candidate inspection; UI notice remains scoped to the initiating ready visit. Existing failure invalidation is unchanged.

Session runtime reviewed at this baseline: one monitor per app, 60s visible-tab poll, coalesced focus/visibility/storage invalidation, max 4 concurrent candidate reads, pending fresh invalidations, and activity throttled by session/restore revision. These are independent of normal private route navigation. Do not suppress server logs or remove authoritative verification. Fresh MFA/status reads and team grant/detail reads remain separate pending a consumer-specific display-vs-proof review; no global cache change.

Acceptance (manual, not executed): navigating/remounting AuthLayout causes zero automatic GET /ready; pressing Check backend sends one GET, repeated click while pending admits none, retry sends one GET, leaving layout aborts unfinished check; control absent outside local development. Account/TeamList/PersonalWorkspace share stable workspace query; returning from detail within freshness does not create another list cache identity; explicit retry and successful/ambiguous mutations still refresh correctly. Session revoke invalidation no longer waits on candidate inspection; verify actual Network and backend logs. DATA-10 source delivered; DATA-11 source reviewed with security behavior retained, DATA-12 runtime measurement open. No tests/build/typecheck/CI or backend changes.

R03-D2a: core/http/error.ts owns normalized ambiguous mutation classification; TeamPage and PersonalWorkspace own detail reconciliation; RTK tags own list refresh. Refresh GET cannot implicitly recreate a team grant. No automatic mutation replay. R03-D2b remains open.


## R02-H3 — MFA display status versus fresh sensitive reads

Baseline `5adc0ac5347ca2cff5ca13e9b8b72e1dad8783d8`. Evidence: AccountSettings and MFASettings used useMFAStatus -> useAccountRead -> useScopedRead, issuing GET /api/v1/me/mfa on each mount. Backend mfa_status.go reads user, credential and recovery-code count under session transaction; only status/capability/count is returned, never secret/hash/proof. Cache-Control: no-store and Fetch cache:no-store remain unchanged; this is bounded in-memory application display state, not HTTP caching or authorization. References: https://redux-toolkit.js.org/rtk-query/usage/cache-behavior and https://redux-toolkit.js.org/rtk-query/usage/automated-refetching.

Decision: useMFAStatusSummary is a display-only RTK Query read, session/restore scoped, 30s retention after last subscriber, 15s mount freshness. Only AccountSettings and MFASettings use it; their buttons navigate, never submit sensitive operations based on cached status. Retain useMFAStatus fresh scoped read for useStepUp (password/email/delete/Google), team transfer/leave and explicit personal-workspace sensitive read. Enrollment/management submit password and factor directly to backend. Status flags/count can become stale due to external changes or recovery-code consumption until revisit or refresh; 15s is not polling or a maximum age while mounted. No persisted cache or new request engine. Initial timings are engineering defaults, not measured values.

MFA enrollment confirm and management regenerate/disable invalidate the affected MFAStatus session tag even on ambiguous acknowledgement or superseded visit. Start/cancel only change pending enrollment, not active status returned by mfa_status.go. Confirmed activation publishes session change and checks candidates even when the original view is gone; enrollment uses existing account/route/restore current guard and perform admission instead of mount-only checks. Session selection/restore resets cache. Backend revocation and verification remain authoritative. No proof in cache.

Acceptance (manual, not executed): Account -> MFA Settings -> Account within 15s of initial successful read and no mutation/session switch: one GET /me/mfa instead of three. Opening Change Password, Delete Account, team transfer/owner leave still triggers fresh status. Confirm enrollment/regenerate/disable invalidates the summary; next visit reconciles; no stale recovery-code display after session/route switch. Refresh reads server, account change clears cache. Verify network, backend logs, authorization and lost acknowledgements manually. No backend, dependency, test, build, typecheck or CI changes/execution. PERF-04/06 source partial; DATA-12 and routing migration remain open.


## R02-H4 — avoid redundant team-label detail reads; retain fresh grant boundaries

Baseline `73facd5cb0031b1f7ffd40c584cddb3805055c4e`. Evidence: TeamPage list branch reads GET /me/workspaces from RTK Query, then performs GET /me/workspaces/:id merely to restore the selected team header, even after a successful detail read on the preceding page. Backend workspace.go:getWorkspace calls workspaceAccess (membership and active grant), GetWorkspaceView, ListWorkspaceMembers and owner-only ListWorkspaceInvitations. listWorkspaces already returns name/logo/kind/role but no grant evidence. Therefore do not treat a list or a cached detail as authorization, and do not globally cache workspace detail.

Decision: retain the existing selected-team label in WorkspaceLayout, adding only original successful detail check time and server access deadline. Within the same mounted session/restore shell, ordinary first list visit may reuse that label for at most 15 seconds after the actual successful GET, and never past the server-reported deadline. The list supplies name/logo; reusing a label cannot extend the original check time. First restoration, missing/mismatched/expired receipt or explicit Refresh still performs the read-only detail GET. No persisted receipt, new store, dependency, or access grant. Layout skips identical selected label updates. The interval is an initial engineering choice, not a measured optimum; external grant revocation can leave a short stale display label. A label is only a navigation affordance; every team detail/command still checks the server. On known team access rejection or workspace-not-found for the current team, clear the label; keep network failure distinct from proof of revocation. Grant acquisition remains in openTeam for explicit switch/creation/initial team-route admission, only after server team_access_required; ordinary list restoration and post-write retry never issue a grant. Existing fresh leave/detail/factor requirements retained.

Acceptance (manual, not executed): successfully open Team Profile, navigate back to Workspaces within 15s of the successful detail response and before grant expiry, same session, no mutation: no second GET /me/workspaces/:id solely for the label. GET /me/workspaces follows its independent existing cache settings. Explicit Refresh, first restored label or return after threshold makes a fresh detail GET and no POST /access. Switching teams or opening Profile/Members/Access always performs fresh server detail/access checks; expired/revoked grant rejection must clear affected selected label, not silently renew it; server remains authority. Account switch/restore remount discards receipt. Verify Network/backend log and failure paths. R02-H4 source checkpoint only; fresh team detail reads intentionally retained; no backend, dependency, tests, build, typecheck or CI changes/execution. R01-J and DATA-12 remain open.

R03-D2b: useQueryRead.ts replaces useQuerySessionReconciliation.ts, consolidates five generated-query callers' display projection, live readiness, retry and session reconciliation without owning server data. Endpoint hooks, cache timing, explicit mutations and fresh sensitive reads remain in existing owners. R03-E next.

R03-D2b integration parent 63c0960b9a0aaf40c452d2d07320058653f8116e: preserve parallel team-label reuse checkpoint; no overlapping production source edits.


## R02-H5a — mutation outcomes and related cache invalidation

Baseline `7592ccd250b729d4742798b27cb0f9bf098ca45a`. Source evidence: Notifications invalidated on every unsuccessful cache update, including definitive API rejection; backend notification_preferences.go validates topic/channel/enabled before the transaction and returns the entire updated preference list on successful commit. Session revoke similarly invalidated on every thrown error. Use existing isMutationOutcomeUnknown from core/http/error.ts: on validated notification acknowledgement and current ready query, update exact cache; on acknowledged write with superseded visit, invalidate; on timeout/network/5xx/decoder ambiguity, invalidate; on definitive rejection, retain the unchanged cache and surface the operation failure (invalid-session reconciliation still belongs to the existing operation handler). Never retry a mutation automatically.

Cross-resource evidence: mfa_enrollment.go and mfa_recovery_lifecycle.go revoke other sessions when activation or recovery-code regeneration commits; MFA disable also invalidates sessions. The MFA views previously only invalidated MFAStatus, allowing a retained Active Sessions query to show revoked sessions after returning. Batch the affected MFAStatus and Sessions tags in one invalidation on successful or potentially committed MFA lifecycle writes; retain conservative MFAStatus invalidation even on rejection (a security operation can affect factor/recovery state). Session cache remains selected-session scoped and reset on selection/restore. No raw recovery code, password or proof enters Redux.

The current branch already includes useQueryRead as the canonical adapter for ordinary RTK Query reads. Keep it, do not reintroduce per-feature request guards or a new cache manager. SessionRuntime's pending/fresh inspection semantics and cross-tab notifications remain unchanged: a newer server mutation/invalidation may require a fresh check, and a superseded visit may have changed the active selection. The same-document BroadcastChannel echo and explicit candidate inspection are a follow-up audit, not a proven safe removal in this checkpoint.

Manual acceptance (not executed): successful notification PUT with valid full response updates cache without GET; rejected invalid preference retains previous data and reports error without GET; lost acknowledgement causes read reconciliation, no replay; stale successful response invalidates affected cache without updating newer UI. Revoke: definitive rejection does not force session-list GET, ambiguous write and success invalidate; invalid_session still reconciles. After MFA confirm/regenerate, cached session list must be invalidated before next visit; verify actual revoked sessions and fresh summary; disable retains logout/restore behavior. Check scope changes and error handling. Source-only; no backend, dependency, test, build, typecheck or CI changes/execution. H5a delivered for these inspected callers; workspace mutation matrix and full session-notification deduplication audit remain open, as do DATA-12 and R01-J.

R03-E1: useSessionRuntime.ts and useSessionController.ts replace .js originals; type actual session, profile, route and operation boundaries with existing contracts. Keep command-only context and provider ownership. R03-E2 remains open.

R03-E1 integration parent 72fde1034d5f79106bb48dbecd77d47bc9c14393: preserve concurrent mutation-outcome and related session-cache fixes, including conditional invalidation inside the migrated controller.

R03-E1 integration also preserves 2d9df8e94d96f0de22cd1ed00de4d7571a8d7792 private-link new-tab restoration, including startup-target selection option, with explicit nullable page guard. No new behavior beyond the integrated fix.


## R02-H5b — workspace mutation projection and reconciliation

Baseline `76ffe087a3c223a9c8b00c6b05355c99300f84f4`. Evidence: workspace.go:changeWorkspace and db/query/workspace.sql:ListUserWorkspaces/ListMyInvitations show the selected actor's list contains own membership/role, workspace name/tagline/logo and incoming invitations. Outgoing invite/revoke_invite, change_role/remove_member of another member (backend forbids self target), and revoke_team_sessions change detail/grants, not the actor list. Previously every TeamPage/PersonalWorkspace mutation invalidated Workspaces unconditionally. Keep fresh team detail after writes, including no automatic grant issuance on retry. Invalidate list only for create/rename/profile/transfer/leave/delete/incoming invite response, acknowledged or ambiguous outcome, or explicit stale membership/list conflict. Personal create conflict personal_workspace_exists and invitation_expired_or_changed/workspace_not_found trigger reconciliation; pure validation rejection need not read again. Revoke grant still clears current label and returns to list, with no list invalidation solely for a confirmed grant revocation. Incoming invitation response relies on existing RTK Query invalidation rather than incrementing local detail revision as well. Do not replay writes. Sensitive transfer/leave_and_delete/personal delete conservatively invalidate MFAStatus since a recovery factor can be consumed; fresh factor checks remain unchanged. No backend, dependencies, additional cache mechanism or persisted data.

Session notification audit: sessionStorage publishes via distinct BroadcastChannel sender and storage event, monitor coalesces synchronous bursts but can receive duplicates across tasks; explicit candidate checks also exist. Do not drop either channel, suppress same-document echoes, or downgrade fresh inspections without a proven replacement preserving mutation invalidation, current-selection changes, storage failure and cross-tab revocations. Deduplication of these hints is still open; no claim of reduced /auth/session traffic.

Manual acceptance (not run): invite/change role/remove another member/revoke outgoing invite -> one fresh detail read after successful change, no list invalidation for the actor solely due to mutation; return to list within normal freshness reuses cached membership. Rename/profile/transfer/leave/create/delete/incoming invite response -> targeted list reconciliation. Revoke grant -> return without reissuing grant or invalidating list solely for revoke, verify actual subsequent server denial. Invalid name/credential rejection -> no list GET solely due to error; stale membership/invitation conflict and ambiguous acknowledgement -> appropriate read reconciliation, never replay. Confirm MFA display summary refreshes after sensitive workspace action; no stale UI result on account switch. No test/build/typecheck/CI execution. H5b workspace scope delivered; session hint audit and DATA-12 runtime acceptance remain open.

R03-E2a: Redux workspace.slice.ts owns shared display labels; remove WorkspaceContext and its layout-local copies. Keep RTK cache and scoped detail as separate owners, local header/form state and transient proofs out of Redux. Context is limited to commands/dependencies and temporary feature ownership; audit E2b next.

R03-E2a integration parent 33d0197545e09feb269cb549ef10aff7b059ccb2: preserve projection-specific workspace list invalidation in TeamPage and PersonalWorkspace.


## R02-H5c — correlate duplicate session invalidation hints

Baseline `eef9ebe58fec6efc0446df1b66055b98cbc187c7`. Evidence: core/session/sessionStorage.ts publishes a BroadcastChannel check_sessions message plus a separately generated localStorage EVENT value for the same notification. subscribeSessionChanges treats both as independent callbacks. core/session/sessionRuntime.ts:monitor coalesces synchronous bursts with a zero-delay timer, but distinct browser tasks can deliver the same mutation during or after an inspection, causing another fresh read. It must not suppress genuinely newer invalidation events.

Change: generate one opaque random UUID per publish and send the same eventId in the existing BroadcastChannel message and storage EVENT value. Each subscription keeps a bounded set of the last 128 valid IDs (FIFO insertion order) and admits each ID once, independent of delivery order or timing. Legacy check_sessions payloads, malformed/missing IDs, registry key updates and storage clear still notify; distinct IDs still notify. If UUID generation fails, preserve the existing uncorrelated broadcast fallback. If either channel fails the other remains available when supported; focus/visibility/polling remain. No user/session IDs, credentials, proof or authentication results in messages. No completed session-response cache, new scheduler, dependency or backend change. Monitor pending-force semantics and same-document echo are preserved deliberately, because callers may have changed the current selection or may only publish without direct reconciliation. Explicit candidate checks remain; they require a separate ownership review, not a blanket removal. Bounded set eviction can allow a very delayed duplicate to trigger an extra safe check, never a skipped new mutation. The bound 128 is an engineering default, not a measured value.

Existing session-store.test.js assertion updated solely to reflect the new wire contract (same UUID on both channels, exact payload has no account data); no new test suite or execution. Manual acceptance: same event ID arriving over both channels in either order -> one notification admission; a distinct ID while a read is pending -> monitor still queues fresh verification; old payload, registry update or clear -> notification; blocked channel/storage -> available transport and monitor fallback; reload/switch account -> existing identity/restore guards remain. With a selected visible tab and no independent triggers, one logical cross-tab publish delivered twice should cause one monitor inspection rather than a possible two. No guarantee of one GET per mutation overall: explicit reconciliation, registry changes, focus and polling are independent. No runtime measurement, build, typecheck, tests or CI executed. H5c transport-level source delivered; candidate ownership review and DATA-12 remain open. R01-J routing target unchanged.

R03-E2b1: remove OperationContext and useOperationFeedback.ts; existing useAction.ts owns one Redux thunk and scoped feedback contract, controller and view callers bind dependencies directly. useAccountScope reads Redux revision directly. Remaining context command/provider audit open.

R03-E2b1 integration parent db5137c9a86998094204f6b16ce013cdad5f632a: preserve parallel browser session invalidation deduplication; no overlapping production source changes.


## R02-H6a — declarative response contracts and endpoint ownership

Baseline `db5137c9a86998094204f6b16ce013cdad5f632a`. Five RTK Query endpoints share baseApi (Native Fetch transport and sanitized catchSchemaFailure), and useQueryRead now adapts cache results to exact-visit admission. In account.api.ts and workspace.api.ts, three static schema checks still repeated queryFn/baseQuery/error handling already supplied by the library and used by notification.api.ts. Export the existing Zod schemas (securityHistorySchema, workspaceListSchema, mfaStatusSchema) and declare query + responseSchema directly; keep existing decoder exports for service/test callers. Keep session.api.ts queryFn because decodeSessions verifies the response's current session against the requested sessionId; a static schema alone cannot enforce this cross-argument invariant. No changes to validation predicates, freshness, cache retention, tags, cancellation, base transport, or dependency versions. RTK Query's native schema failures are mapped by existing catchSchemaFailure to unexpected_response, not raw validation issues. Documentation: https://redux-toolkit.js.org/rtk-query/api/createApi#responseschema and https://redux-toolkit.js.org/rtk-query/api/createApi#catchschemafailure. Source uses pinned RTK 2.8.2 / Zod 4.1.12 and already has this pattern for Notifications.

Endpoint ownership inventory (frontend /api/v1 prefix except /ready):
| Read | Owner | Trigger / retention |
| --- | --- | --- |
| GET /ready | useHealth | explicit local diagnostics |
| GET /me/workspaces | workspace.api + useWorkspaceList | subscribe, 30s mount freshness / 60s retention |
| GET /me/sessions | session.api + ActiveSessions | subscribe, 15s / 60s; requested session validation |
| GET /me/notification-preferences | notification.api + Notifications | subscribe, 60s / 60s |
| GET /me/mfa (display) | account.api + useMFAStatusSummary | subscribe, 15s / 30s |
| GET /me/mfa (sensitive) | useMFAStatus or personal workspace read + mfaService | action-scoped fresh read |
| GET /me/security-history | account.api + AccountData | dialog mount/retry, zero retention |
| GET /me/workspaces/:id | TeamPage or PersonalWorkspace + workspaceService | fresh detail/grant check; bounded label-only reuse |
| POST /me/workspaces/:id/access | TeamPage + workspaceService | explicit admission after team_access_required |
| GET /me/sign-in-methods | AuthorizedApps + useAccountRead + accountService | fresh visit snapshot |
| GET /me/profile | sessionRuntime/accountService | session restore/profile confirmation |
| GET /auth/session | sessionRuntime/sessionService | candidate/selected verification, focus/visibility/poll/hint |
| POST /auth/session/activity | sessionRuntime/sessionService | trusted active-tab input, throttled |
| GET /profiles/:username | publicProfileService | isolated public profile entry |
| proof/issuance/write endpoints | feature services + useAction/useRouteAction | explicit operation, no proof in RTK cache |

Existing useAccountRead remains justified by at least two consumers (fresh MFA and AuthorizedApps), and useScopedRead owns scoped fresh snapshot/cancellation; neither is a second general cache. Do not remove explicit candidate reconciliation or same-document hints without addressing current selection changes. Current routing blocker remains evidenced by RouteRenderer calling useRoutes(routes, renderPath(viewPage, teamId)), AppRoutes selecting lazy route collection from Redux, and useRouteNavigation synchronizing Redux state with browser location. R01-J2 inventory and native routing migration remain open; do not merge security/route guards or remove transient state prematurely.

Manual acceptance (not executed): valid response matches previous decoded projection; malformed/unknown fields cannot enter cache as unvalidated data; schema failure surfaces unexpected_response without raw payload; requested-session mismatch still rejects; cache and network behavior unchanged for H1-H5c scenarios. No benchmark, build, typecheck, tests or CI execution. H6a canonical schema source delivered, runtime and full routing integration open.


## R01-J2a — admit native browser navigation; migrate the durable sidebar links

Baseline `699fea5e0ebac5842766a250850441a39126f764`. Evidence: useRouteNavigation observes useLocation but ignored every non-POP navigation; React Router Link/PUSH/REPLACE could update the address while Redux navigation and synthetic RouteRenderer remained on the previous screen. ApplicationProvider's onBack handled session admission, busy/expired restrictions, proof cleanup, history normalization and deep-link restoration. Sidebar used Button + custom navigate even for durable destinations. Introduce no new routing framework: rename the existing callback to onLocationChange and admit external PUSH/REPLACE through the same browser navigation handler as POP. A non-POP location already matching the committed canonical pagePath, with no search/hash, is an acknowledgement/no-op, not a second route restart. POP is always admitted. The callback still validates selected/confirmed session, busy/expired state, guest destinations and aliases; existing internal command commit, proof clearing and synchronous revision guards are preserved. Native links now drive account and team sidebar destinations via absolute pagePath, with existing aria-current group highlighting, disabled busy behavior and visual styling; unavailable API Keys stays a disabled button. Modified-click/open in new tab uses native browser semantics. Header search, account switch, auth steps and mutation commands remain explicit actions. No credential/proof added to URL or history state.

This is a migration bridge, not final URL authority. AppRoutes still selects lazy module from Redux, RouteRenderer still uses synthetic renderPath, and transient screens still share browser root. Native same-canonical-path non-POP navigation without query/hash is treated as a no-op (use explicit restart for operation lifecycle); aliases and invalid destinations still normalize via handler. Blocked external navigation can replace its just-entered history entry with the admitted route. Do not change the synthetic location wrapper until provider ownership and temporary screens are migrated; otherwise layouts/views can remount and stale guards may break.

Dependency inventory (verified key owners at baseline):
- config/routes.config: IDs, access/layout metadata, durableRoutes, aliases, synthetic renderPath; route arrays bind path/component/layout; routeModules handles lazy module preload; location.ts handles match/generate/normalize. Keep durable config, migrate synthetic-only paths after feature state.
- ApplicationProvider/useRouteNavigation/navigation.context: commands, browser reconciliation, proof cleanup, revision getters. Transitional; durable sidebar now Link.
- redux/navigation.slice/store/App: page/teamId/revision and startup seed, selectViewPage. Remove only after URL owns durable matching and visit identity replaces revision consumers.
- AppRoutes/RouteRenderer/PageVisitBoundary: lazy collection, synthetic match, feature provider and visit resets. Preserve provider scope and native Outlet; migrate matching last after temporary screens are isolated.
- useSessionController/useSessionRuntime/session.slice: restore target, candidate receipts, activity eligibility and expiry transitions; preserve exact identity/restore scope.
- useAction/useAccountScope/useRouteAction/useQueryRead/useScopedRead: command admission, fresh reads and stale continuation; retain synchronous guards, not cache keyed to route.
- WorkspaceLayout/PageFrame and views: route chrome and selection, headings, account/team commands; durable destinations migrate to Link, commands remain action functions.
- AuthenticationProvider/PasswordResetProvider/EmailChangeProvider/GoogleAccountProvider, verification.js, bootstrap/initialPage: proof startup and temporary screens; J3 must preserve synchronous URL proof consumption, no proof persistence, back/reload behavior and provider lifetimes.
- scripts/check-dist.mjs/report-build.mjs/trace-ui.mjs and routes/architecture tests: audit against native matching before removing route metadata. Full caller-by-caller inventory not yet closed.

Manual acceptance (not run): native sidebar link PUSH from Account to Notifications/Sessions/Workspaces and team Members/Profile/Access updates address and view once; same active link does not restart; modified click opens actual durable URL; Back/Forward works; deep link /workspaces/:teamId/settings/profile and aliases normalize; malformed team ID rejected; busy/expired or unconfirmed restore cannot admit an unauthorized view; native guest location cannot sign out a selected account; no transient proof recovery from browser history. Verify cache reuse and no extra GET on bridge acknowledgement. Source-only; no backend/dependency/test/build/typecheck/CI changes or execution. R01-J2a delivered; full J2 inventory/J3 temporary ownership/J4 URL matching and runtime acceptance remain open.

## R03-E2b2a — remove command subscriptions from state-only consumers

Baseline 699fea5e0ebac5842766a250850441a39126f764; preserve endpoint response-schema and ownership checkpoint. Source audit found 22 view/feature consumers destructuring only busy from useOperation(), although that hook acquires both SessionActionsContext and NavigationContext and constructs perform. Replace these calls with useAppSelector(selectBusy), remove unused command imports, and normalize existing bare useSelector in the touched files to the typed hook. Profile and useSensitiveAction read navigation.page directly; ChangeEmailForm and GoogleConnection read page directly and acquire only the navigation commands they actually use. No new hooks, state, providers, dependencies or HTTP changes. Redux owns shared application state; command hooks are reserved for consumers that execute commands. This removes unnecessary context subscriptions, not a measured render/latency improvement. Keep session controller as the single runtime lifecycle owner and preserve React Router history/proof cleanup. See https://react-redux.js.org/api/hooks (selector subscriptions) and https://react.dev/reference/react/useContext (context subscription). Debug by inspecting operation.slice selectBusy, navigation.page, and actual command calls; local render profiling and manual navigation/form/expiry checks remain pending. No test/build/typecheck/lint/CI/deployment executed; no backend edits. R03-E2b2b remains for typed context/provider and remaining caller closure.

Integration parent b24c8a845a458201e157923140d2009fed798305: preserve native router navigation and workspace sidebar links; no overlapping production source paths.


## R01-J3a — password recovery acknowledgement belongs to the feature

Baseline `894a428af723548b2f492ff6fa8229fa729e87a6`. Evidence: successful forgotLink previously committed routePublic.recoverySent (email-sent, /_flow/email-sent), even though it shares PasswordResetProvider with ForgotPassword, needs no new URL and is only an acknowledgement. Removed this synthetic route from config, bindings, provider selection and layout/session route lists. PasswordResetProvider/usePasswordRecovery own the local sent receipt (normalized address + originating route revision); a synchronous ref retires the request form on successful acknowledgement, resend uses exactly the acknowledged address and existing server cooldown, and route/session/proof admission remains checked through captureVerificationRequest. Ordinary navigation clears the receipt via existing verification cleanup; route restarts cannot reuse it. Expiry of a selected session on this page still follows existing forgotPassword preservation behavior. No proof, password or receipt persisted in URL/history/storage/Redux. Successful request remains on /forgot-password, creates no extra browser history entry; reload starts the normal startup selection, never restores sent state. RecoverySent remains a feature component, not a binding; heading translated via auth.RecoverySent.title; ForgotPassword owns document title for its two stages, and confirmation focuses the content. Keep shared email prefill, privacy-preserving confirmation, resend cooldown and all reset-token validation/consumption paths unchanged. ResetSuccess, registration, MFA and mailbox proof stages still use existing routing; migrate separately. No backend or dependency changes.

Manual acceptance (not executed): submit valid email -> one POST /auth/password/forgot, sent confirmation and document title, URL unchanged; nonexistent account receives same privacy-preserving message; resend before cooldown rejected, after cooldown sends same address; rapid repeated initial submit not admitted after receipt; navigate away/Back/reload -> no old confirmation or credential restored; changing session while request pending cannot display obsolete result; signed-in Set Password action retains behavior; reset email fragment scrub/validation and password reset success still work. Inspect EN/VI titles and keyboard focus. No build, typecheck, test or CI execution. J3a only; J2 full dependency inventory, other temporary stages, native URL matching and removal of Redux Navigation remain open.


## R03-E2b2b — feature Context credential projection and proof admission

Baseline e9cf5c2b3ac7b8de8c278459d9471f36ee64d294 preserves the Google sign-in AccountSettings entry. Inspect actual callers: MFALogin reads only deadline, RegistrationCode reads email/expiresAt/until, ChangeEmailForm needs issuing ID, new email and presence of a link. Prior feature Context values carried complete MFA login/browser proofs, registration browserToken and email-link tokens although UI does not use them. Project display data only (MFA deadline, registration timing/address, email-link id/email/available). The actual proof stays in the owning hook; no Redux proof, new provider or additional state store. Existing registration browser-proof persistence and OAuth attempt contract are unchanged.

MFA: replace consumedProof with exact activeProof reference, clear synchronously on clear/unmount/consumption; do not retain a consumed proof as a replay guard. Compare reference for admission and expiry; keep current continuation for server-issued session reconciliation even when the proof is consumed. Registration: activeChallenge matches the rendered receipt; clear/finish invalidate before React renders, update reference with server timing; link token is ref-only (not rendered). Email change: exact live link/authorization reference gates command admission, recheck issuing registry identity and address before mutation, clear only matching proof in finally. Google link: recheck callback identity after lazy service load, before consuming proof and submitting. These guards reject stale closures and are not server authorization or a global replay guarantee. No automatic retries or change to server wire contract.

Keep feature providers across their multi-screen routes because they own transient proof/clock lifecycle; a per-view instance would lose that state, and Redux should not hold the credentials. SessionActions and Navigation remain executable dependencies of the single runtime/router owner; no second state engine. No Context removal claimed this checkpoint. Remaining work: typed context/provider and startup proof lifetime review (bootstrap still carries startup proof references), remaining stale caller audit, manual verification. Debug with breakpoints at activeProof/activeChallenge/requestCurrent/callback identity (inspect equality, not token values), Redux route/restore revision and Network request ID. References: https://redux.js.org/style-guide/ and https://react.dev/reference/react/useRef . No backend, new dependencies, test/build/typecheck/lint/CI/deployment executed. Source review only; R03 remains open.

Integration parent 6ee51b97c9ca2d3d8025d56b51205a24b4de9e8b: preserve password recovery acknowledgement ownership; no overlapping production source changes.


## R01-J3b — registration OTP and verified acknowledgement as feature stages

Baseline `6ee51b97c9ca2d3d8025d56b51205a24b4de9e8b`. Evidence: useRegistration already owns challenge, OTP, link token, timing, proof revision and server operations; AuthenticationProvider still committed registrationCode and registrationVerified synthetic routes solely to change UI. Remove both definitions/bindings/provider cases and obsolete session-preservation entries. SignUp renders form/code/verified according to the existing registration hook's stage. RegistrationLink remains a startup proof entry for now, renders its verified acknowledgement locally and never issues a session. Stage ref and existing proof/visit/restore/selection guard reject old form and OTP callbacks synchronously; begin/finish increment proof revision; clear resets stage. OTP submit/check/resend now bind to Sign Up plus code stage, not synthetic route. Delivery-failed registration with usable proof transitions to code, explicitly retains failure and Retry-After, without duplicate operation feedback for old form. Google initiation from a stale signup form is blocked once code/verified stage entered. Start Over still invokes explicit same-page restart and cleanup. Existing browser-bound pending registration metadata in localStorage is retained unchanged for mail-link verification in the original browser; no new persistence or credentials in Redux/history/URL. Do not claim registration proofs are entirely memory-only. Link URL is scrubbed before boot as before; startup link route and cross-tab status check preserved.

Presentation: feature titles/heading translations replace obsolete route copy; SignUp/RegistrationLink own document title for their stages, PageFrame no longer races them. Stage marker and CSS preserve centered verification layout and hide signup showcase without a new layout context/Redux subscription. Focus moves to code/verified content. Sign Up stays /sign-up through OTP and verified acknowledgement, no synthetic route/history entry; reload does not restore local stage. Link verification keeps its existing scrubbed startup URL; return to sign-in remains an explicit command. Remaining synthetic startup link and MFA/other auth stages still open. No backend changes, dependencies, test additions or execution.

Manual acceptance: valid registration -> OTP without URL change; usable 503 delivery_failed response -> OTP + failure and resend timing; expired OTP and resend deadline enforced client and server; resend after cooldown and status check -> correct challenge/verified result; same-browser verification link -> status/verify and local success; invalid link -> existing failure/return; verified never signs in automatically; Start Over clears current stage and form password, leaving/reloading clears local state; obsolete callback cannot update new route or submit another registration; verify centered UI/EN/VI title and keyboard focus. Source-only; build/typecheck/test/CI and runtime acceptance not executed. R01-J2 full inventory and J3 remaining stages open.

Integration: re-applied on cb9fff6abac210e2283c61fae5f6283b1cc648e6 preserving activeChallenge/linkToken refs, sanitized context projection, current session-controller reconciliation and concurrent AuthLayout account-chooser changes. Full source caller scan could not complete within connector call limits; runtime acceptance remains open.


## R03-E3a — startup proof ownership and typed verification boundary

Baseline cb9fff6abac210e2283c61fae5f6283b1cc648e6. Source evidence: bootstrap.ts froze a runtime object containing every raw startup proof, while createVerification copied the same references into a second startup object. register()/clear() released only the copy, leaving the raw credentials reachable via AppRuntime for the application lifetime. Bootstrap now computes initial page, initial email, remember preference, callback intent/error and a stable hasStartupProof flag, then stores the already consumed proof object in one mutable startupProofs.current slot. No raw proof fields on the frozen runtime. App initializes Redux from metadata only; controller idle-guest admission uses the immutable hasStartupProof fact (not whether the holder has been consumed). Existing initial page precedence, early URL scrubbing and guest restore rules remain unchanged.

Migrate verification.js to verification.ts with typed context, startup slot, readonly startup read and cleanup callback. ApplicationProvider passes the same holder, not a copy. PageVisitBoundary and all four feature providers import the .ts file; delete old .js without wrapper. On committed feature registration release startup.current; ordinary navigation cancellation releases it before cleanup and clears the Redux draft in finally. Keep startup data available during suspended/lazy rendering until the feature registers. Existing feature-local state owns adopted proof; no transfer to Redux, no additional persistence. The holder release removes the durable runtime reference; it is not a guarantee of immediate garbage collection or memory erasure (previous render props, pending closures and feature-local state can still hold values). No changes to registration browser-proof persistence, OAuth attempt storage, backend or network behavior.

Debug: main.tsx -> bootstrap.ts -> App.tsx / ApplicationProvider -> PageVisitBoundary -> verification.ts register/clear -> feature hook. Inspect presence/absence of startupProofs.current, not values. Verify initial reset, registration link, email link/authorization, Google login/link/error, ordinary guest restore and cancelled lazy feature; after adoption/cancel the startup holder must be null while the feature may retain its valid local proof. Static diff review only; no build, tests, typecheck, lint, CI or deployment. Remaining E3b: type SessionActions/feature command contracts and complete caller/import audit. No claim R03 runtime accepted or closed.

Integration parent 529ce265164199122f5a5157fa1b72a144f3d312: preserve concurrent registration/recovery/password changes; apply only verification import and startup metadata admission adjustments to overlapping files.


## R01-J3c — primary authentication and MFA challenge ownership

Baseline `53f502f9b066cc392a26ae53cadf97cb142c96cc`. Evidence: usePrimaryLogin already owns the transient loginProof/browserToken/deadline and active proof reference, but AuthenticationProvider previously called clearProof + choose(null, routePublic.mfaLogin.id) before receiving any issued session. That changed session selection/restore revision and synthetic route merely to render a factor form. Remove mfaLogin route definition, binding, provider case and compact-page entry. SignIn and SignUp render the same MFALogin component when their authentication hook holds a challenge; Google callback from registration can therefore stay on its originating Sign Up screen. No extra Redux state or navigation provider. The existing clearProof cancels competing proof state before installing the new pending proof, without selecting a session or committing a route. Guard challenge admission to sign-in/sign-up, current visit and no selected session. Old password, signup and Google commands cannot start while the active MFA proof exists. MFA clock belongs to the hook while proof is present; registration clock remains independent. Factor request uses captured originating page/revision, restore identity and exact active proof, and submitMFA retains deadline checks. Consume active proof synchronously after confirmed backend response; keep factor screen visible while acceptSession confirms profile; issued session reconciliation uses original visit guard, independent of consumed proof. A superseded operation may register a server-issued candidate but never select it. Mark factor operation primary-auth so timeout handling still reaches signInTimeout from either origin. Invalid/expired proof and explicit cancel restart Sign In through existing clear/restart navigation. Reload or leaving the origin discards transient MFA state; no new storage/history/URL proof. The existing cross-tab candidate behavior, backend proof issuance and session restoration remain unchanged.

Presentation: move MFA title/subtitle to feature locale copy; SignIn/SignUp own title during feature steps. Focus the factor content on mount; use existing CSS stage presentation to hide signup showcase and sign-in navigation links while verifying. Sign-in-origin MFA now inherits the compact sign-in shell; signup-origin MFA uses the centered signup verification presentation rather than a separately mounted layout. Visual parity is not verified. No backend, new dependency or new file. Manual acceptance: password login and Google login from Sign In and Sign Up -> MFA required shows factor form on origin URL without session selection; TOTP and recovery factor -> issued cookie then profile confirmation and protected route; invalid factor allows retry on live proof; expired/invalid proof and cancel restart Sign In, no password retained; timeout from either origin -> existing timeout screen; rapid repeat or stale form cannot send another primary/factor request; reload/back/new tab cannot restore MFA proof; late success after leaving registers candidate without switching current selection. Confirm no unnecessary session restore/reset solely on entering factor step, EN/VI titles, focus and responsive presentation. Source-only, no build, typecheck, tests, CI or runtime measurements executed. Full caller inventory remains open; J3d email change next, native routing migration still open.


## R01-J3d — email-change delivery acknowledgements within their originating feature

Baseline `74fb7b3022aa708bc798788f9d2d79b26abaa1b1`. Evidence: EmailChangeProvider committed changeEmailMailboxSent, changeEmailSent and emailChangeSentMailbox after successful delivery requests, although useEmailChange already owns the authorization/link proofs and requests. Remove those three synthetic route definitions, bindings and provider cases. Retain distinct signed-in password and mailbox request pages and public authorization/verification startup entries: their session admission differs. useEmailChange now holds a local receipt (kind, acknowledged address, originating page and existing captured-current guard) and synchronous activeReceipt ref. Only the current visit can render an acknowledgement; once received, stale request-form callbacks cannot submit a second write. Ordinary proof cleanup resets receipt; public proof consumption in finally, issuing-cookie identity checks, profile confirmation, session-invalid reconciliation and onEmailChanged remain unchanged. Verified address in acknowledgement is from validated backend response, not editable shared draft. Existing Redux newEmail is retained only as prefill for a subsequent explicit request. New-link action retains cooldown, restarts original request explicitly and requires fresh password/factor or current mailbox proof; never replays old reauth/link token. No new persistence, state manager, HTTP request or dependency.

ChangeEmail and MailboxChangeEmail render the existing acknowledgement components locally and unmount the request form (including password/factor inputs). Move two shared acknowledgement headings to account.EmailVerification locale keys; remove the obsolete public-to-private copy alias, retain identity pageCopyKey for script consumers. Feature owns its document title; focus acknowledgement content. Workspace and auth shells stay on the existing page rather than mounting a different route. Keep account-return and public account-chooser commands. The final email-changed result remains separate for J3f because backend confirmation revokes sessions and must reconcile selection; do not conflate delivery with completion. Existing request entries still use synthetic rendering; no claim of completed URL migration.

Manual acceptance (not executed): password-backed email request -> validated new address acknowledgement, old email unchanged until final confirmation; wrong password/factor or failed delivery -> existing error, no receipt; request-new-link before cooldown blocked, after cooldown restarts request and requires new proof. Passwordless user -> current-mailbox acknowledgement; open security link in original browser -> authorization form -> new-mailbox acknowledgement with consumed proof; open final link -> verify issuing session/profile and change email, existing session reconciliation and final confirmation. Repeated stale callbacks and late results after navigation/session change cannot display acknowledgement in new visit. Reload does not restore local receipt. Confirm EN/VI copy, title, focus, current shell and browser history. No build, typecheck, test, CI or runtime measurements performed. J3d delivery source only; full caller audit, final result, startup proof entries and native Router migration remain open.


## R03-E3b1 — typed authentication feature contracts

Baseline 1835908375267601c0cec09126461d271f4bdd4e includes primary MFA as a local feature stage; preserve it and the registration/recovery stages. Prior app/authentication/context.js used untyped createContext(null), and four JSX providers accepted implicit props/commands. Define explicit public display/command types in app/authentication/context.ts, using existing action/service input and OperationResult types, startup read type and registration metadata projection. No runtime import of auth action/service from the context. Four providers migrate to TSX, explicitly type props and context values; update providerModules.ts lazy import and report entry together. Update twelve inspected View callers and delete old JS/JSX files. Registration stage and recovery validation have explicit JSDoc unions at remaining JS hook boundary; this is incremental migration, not a claim that hooks are strictly checked. Narrow caught delivery failure using ApiError and isObject before decoding, remove unused dispatch import. No change to primary MFA stage, authorization, cache, route or proof persistence. Preserve feature owner and lazy chunk architecture rather than duplicating state in Redux.

Debug: Ctrl+Click useAuthentication/usePasswordReset/useEmailVerification/useGoogleAccount -> context.ts public command/display contract -> providerModules.ts and typed provider -> existing feature hook -> action/service. Type contract contains no token fields, no new state or provider. Verify lazy provider entry paths and import graph, manually exercise sign-in/MFA/registration/recovery/email change/Google. No build, tests, typecheck, lint, CI, or deployment executed; compatibility at JS hook boundaries still needs compiler/runtime acceptance. Remaining E3b2: app SessionActions context, ApplicationProvider and final source-wide caller/dependency audit. No claim R03 closed.

Integration parent 32ccd5811e120279a22218870ceb66486943fd5b: preserve local email acknowledgement and removal of recovery resend; typed email receipt metadata and removed obsolete recovery command. RecoverySent no longer consumes context, so 11 rather than 12 View callers need migration.


## R01-J3e — Google connection completion belongs to session reconciliation

Baseline `32ccd5811e120279a22218870ceb66486943fd5b`. Evidence: useGoogleConnection owns OAuth start, single-use callback and explicit completion; securityActions.ts sends googleComplete with issuing session and factor, or reauthenticates then unlinks. google.go:linkGoogle calls invalidateSignInChange for the committed association. The existing session controller forgets the invalidated session after either link/unlink and used two synthetic routes googleLinked/googleUnlinked merely to show a success message and a Return to Sign In button.

Decision: remove both result route definitions/bindings and move their EN/VI copy into existing operation feedback. On current confirmed success, retain forgetInvalid and expired-state cleanup, explicitly clear selection and replace/restart at the real Sign In destination with resetDraft, preserve email prefill and publish the localized notice after selection transition clears old feedback. This intentionally removes a redundant confirmation click; no automatic login or session acceptance after connection changes. The notice is non-credential application feedback cleared by the existing operation/navigation lifecycle, not a persisted receipt or authorization evidence. If the initiating view is obsolete, do not navigate or set notice; if the same invalidated record is still selected, request authoritative checkSelected as in the existing MFA-disable/logout reconciliation paths. Keep candidate verification and cross-tab notification.

Audit: authLinks.ts consumes callback URL synchronously before app startup, removes the one-time sessionStorage attempt, checks state/age/code and retains the existing browser-token contract. Bootstrap/initialPage/GoogleAccountProvider still adopt link callback only within the selected-session admission path. useGoogleConnection consumes callback before completion, uses exact route/restore/record guard, and does not replay writes. Keep these mechanisms unchanged; no new storage or proof exposure. googleLink/googleUnlink confirmation entries remain for password/factor admission and callback adoption; they are not mere result stages. Login callback still feeds primary authentication and MFA. No backend or dependency changes.

Manual acceptance (not executed): valid Link or Unlink -> old session revoked, Sign In with correct prefilled email and localized success notice, no intermediate result URL or extra Return button, no new session until valid authentication; other tab/candidate state reconciles. Wrong password/factor, invalid/missing callback, mismatched state, callback reload/back and timeout must not produce success notice; retain existing failure/session handling. Late success from obsolete visit does not hijack navigation; if same revoked record still selected, fresh inspection reconciles it. Verify notice cleared on new operation/navigation, EN/VI copy and profile confirmation after re-login. No build, typecheck, test, CI or runtime measurements. J3e result-stage source delivered; callback/confirmation entries, J3f security results and J3g startup, full caller inventory and native URL matching remain open.


## R01-J3f — security mutation results use canonical Sign In

Baseline `235ece51ebf6fcd49fe3a5c7332fc98c6a704280`. Evidence: account_security.go:changePassword always revokes the current session (all other sessions only if signOutOthers is true); email_change.go:verifyEmailChange revokes the account's sessions. The existing password reset handler reconciles revoked candidates and remembered metadata. Three result routes resetSuccess/passwordChanged/emailChanged only render ReturnToSignIn (heading + button), although each committed operation requires reauthentication. Remove those route definitions, bindings, resetSuccess presentation and proof-preservation entries. Reuse the existing session controller to transition directly to Sign In after confirmed success and exact current-visit admission. Extract a small local requireSignIn(email, noticeKey) for reset, password change, email change and Google link/unlink: clear expiry, choose null with replace/restart/resetDraft, set canonical email, publish localized success feedback after transition clears previous messages. No new global state, receipt or proof persistence. Keep individual mutation reconciliation distinct: reset checks affected selected record/candidates and remembered account expiry; password change forgets only issuing record and inspects remaining candidates according to backend authority; email change uses server-returned address, retains selection match guard and remembered account replacement. For obsolete password/email completion, preserve current selection and navigation, but if the issuing record remains selected, perform authoritative fresh checkSelected; no success notice on unrelated visits. Do not replay writes. Existing invalid/expired proof, timeout and failure behavior remains unchanged. SignInTimeout is retained deliberately because it is an error/retry state, not a successful mutation acknowledgement. ReturnToSignIn has no remaining binding; component files retained until complete source-wide reference audit, rather than assuming no script/test consumer. EN/VI route copy moved to feedback.account-actions.

Manual acceptance (not executed): reset success -> Sign In with reset address and notice; reset proof consumed; change password signOutOthers on/off -> current session always ends, other sessions follow backend choice; email change -> updated canonical email, old account session invalid, remembered account updated; Google link/unlink behavior preserved. Back does not reopen a usable consumed proof or protected screen; fresh Sign In required. Failed or ambiguous mutation does not show success; obsolete completion cannot hijack a different account; verify localized notice lifecycle, candidate sync and cross-tab revocation. No backend, dependency, new file, build, typecheck, test or CI changes/execution. J3f successful-result source delivered, final dead-code/caller audit, timeout ownership and J3g startup plus native Router migration remain open.


## R01-J3g1 — render session restoration outside route matching

Baseline `037b4bc95a8853601c99696dd5364532cbe24fa1`. Evidence: selectViewPage derives Loading for an unconfirmed private destination; initialPage and session commands also use loading as a pending-restore sentinel. AppRoutes previously loaded PublicRoutes and RouteRenderer matched /_flow/loading solely to display a retry/switch-account screen. Loading is not a browser resource. Remove its public binding and exclude the existing compatibility sentinel from the binding completeness check. AppRoutes renders the lazy SessionRestoration component before selecting a route collection. Reuse AuthLayout with optional children; actual routes still use native Outlet. Keep existing Loading component and its retry, switch-account, failure, expiry dialog and locale behavior. No new Redux state or request mechanism. The new entry shares the same lazyFeature promise for rendering and preloading; routeModulesForPage(loading) returns only this entry. report-build and trace-ui describe the standalone entry rather than reporting a public route binding. No claim of measured chunk-size or request savings.

Retain routePublic.loading ID, its metadata/copy, and selectViewPage temporarily because initialPage, session commands, guard redirects and route revision logic depend on it. Do not remove the restoreTarget or change browser history while a restore is pending in this checkpoint. Existing bootstrap proof consumption, profile confirmation, exact selected-session revision, pending deep-link/team ID, onboarding decision, expiry, and OAuth link confirmation remain unchanged. This is removal of the render binding, not final removal of the internal navigation sentinel. No private route module mounted by the restoration view. No new dependency/backend/test modifications. Manual acceptance (not run): reload protected deep link -> restoration UI, no private view/API subscription before confirmed profile; successful restore -> correct destination/team ID or onboarding; unavailable profile -> retry and switch controls, invalid session -> expiry/chooser; accept login/continue with confirmed snapshot -> target without unnecessary restoration render; startup OAuth link -> still requires confirmed issuing session; public authentication routes unaffected. Verify build artifact report and ui trace, responsive layout, focus, retry and stale response guards. J3g1 source only; J3g2 remove loading sentinel and timeout ownership after native URL admission is prepared; full caller inventory and runtime acceptance open. No build, typecheck, test, CI or benchmark executed.


## R01-J3g2a — restore the actual destination rather than navigating to Loading

Baseline `389c8ed04ac73981b23ae138e3a58814f150a076`. Evidence: J3g1 removed Loading's binding, but resolveInitialPage, choose default, acceptSession, continueSession, cross-tab adoption and guest rejection still committed routePublic.loading.id; onRestore then committed a second destination. With a selected candidate, resolveInitialPage now returns the requested durable protected page (or Account); App seeds the existing validated team parameter. Login and cross-tab adoption choose Account; initial chooser selection resolves its deferred protected target before selecting, and later chooser visits cannot reuse that startup target. The controller retains a deferred target only for the initial chooser, not ordinary selected-session restore. Remove preserveStartupTarget option; onSelect always clears the deferred target after the destination is captured. useSessionRuntime.choose defaults to Account for a record and Sign In for null. Guest navigation during unconfirmed restore retains the pending private destination and teamId, rather than replacing it with Loading. Initial browser history canonicalizes the real destination; deep links stay intact, aliases normalize, and ordinary startup guest URLs with a selected record replace to Account. 

The existing selectViewPage/visiblePage and AppRoutes SessionRestoration branch remain the render admission gate: unconfirmed private destination renders restoration, not private View. onRestore redirects ordinary protected destinations to onboarding if the confirmed profile requires it; otherwise preloads the now-visible destination without another commit. Special startup Google Link still requires confirmed session and keeps its existing callback-specific destination. No change to proof adoption, session identity/revision checks, profile retry, expiry, chooser admission, or backend requests. Loading metadata remains temporarily for presentation, locale and build diagnostics only; no new navigation command should target it. Explicit sign-in timeout and remaining non-durable security/proof screens are unchanged. Existing initial-page test expectation updated solely for changed startup selection contract; no new tests or execution.

Manual acceptance (not run): selected session reload /account and team deep link -> retain canonical destination throughout restore, no private View/queries until confirmed; alias -> canonical path; selected session guest URL -> Account restore; no candidate -> Sign In, multiple candidates -> chooser; original chooser resumes startup team deep link once, subsequent switch defaults Account; login/Google/MFA -> confirmed Account or onboarding; incomplete onboarding -> onboarding replaces destination; unavailable profile -> retry/switch without losing destination; invalid -> existing expiry reconciliation; native guest/back navigation while restoring cannot clear selection or replace pending team target; OAuth Link proof remains single-use. No backend, new files/dependencies, build, typecheck, test, CI or benchmark execution. J3g2a changes navigation destinations but retains derived Loading view metadata, Redux navigation and synthetic proof routes; full caller audit, sign-in timeout and native URL matching still open.
