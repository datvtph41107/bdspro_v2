# FE-06 — Frontend architecture, coding standard and library adoption

Status: DECIDED TARGET / IMPLEMENTATION OPEN — see [FE-06 technology and source standard](../engineering/FE-06-FRONTEND-ARCHITECTURE.md). No runtime implementation or acceptance in this checkpoint.
Baseline: b45140be119af5e0de2ef06d7d709a3675eaeb13. Branch: dev. REQ-06 S07 remains paused. Scope: frontend and its development tooling; preserve backend contracts and security semantics.

## Objective

Make the source discoverable and maintainable for a small team. A file, directory, export, hook, wrapper and dependency must justify its existence through an actual consumer, responsibility or invariant. Prefer proven libraries where they replace custom infrastructure; do not add parallel owners, speculative abstractions, compatibility wrappers or folder depth for appearance. Preserve direct IDE navigation and explicit route declarations in the established Lumi CT style.

## Source observations (baseline)

331 tracked files under frontend, including 317 under src: 185 .js, 86 .jsx, 73 index.js/index.jsx public-entry candidates, 19 .test.js. Counts overlap; this is an inventory, not a full audit. views: 116, components: 54, core: 33, hooks: 18, app: 17, layouts: 16, services: 13, routes: 10, redux: 6, config: 5.

- routes/index.jsx implements AppRoutes rather than only exporting a public entry. public.routes.jsx and private.routes.jsx combine declarations and rendering. routes/pages.js imports/re-exports layout presentation for historical checks; canRenderWorkspace and route metadata have historical callers/checks. routes/load.js and app/authentication/providers.js split loading responsibilities. Review actual graph and URL/navigation ownership; do not remove lazy boundaries blindly.
- hooks/verification-request.js exports pure capture functions rather than hooks; useSensitiveAction.jsx genuinely contains JSX, but combines hook and field presentation. Audit by content rather than mechanically renaming.
- Profile.jsx owns two route screens, onboarding and settings, with different form contracts. It mixes alias and deep relative imports and dense one-line handlers. Review whether distinct views with shared schema/action are simpler; do not clone forms.
- app/context.js contains session commands and operation context/hooks; ApplicationProvider coordinates many responsibilities. Review without moving the same orchestration into another giant wrapper.
- services/accountService.js and contracts/account.contract.js illustrate differing naming schemes; determine whether an export is used before moving or deleting it.
- 73 module entries require caller review, not blanket removal. Existing architecture.test.js requires module entries and import boundaries; update conflicting assertions only after deliberate ownership decision.
- Vite config resolves ~; Node tests use relative imports with extensions. Inspect IDE and Node resolution before changing aliases.
- Existing engineering documents include superseded descriptions. This requirement is the forward decision tracker, not evidence that older runtime gates passed.

## Source conventions (target; implementation tracked in ARC-01)

- .jsx for modules containing JSX; .js for non-JSX modules, including hooks, schemas, services, stores, config and pure functions. A hook returning JSX is not a naming violation by extension alone; review presentation ownership. TypeScript is the selected target; use .tsx/.ts in the staged migration. No mixed JS/TS duplicates.
- React component/view/layout: PascalCase and matching principal symbol. Hooks: useCamelCase. Service: camelCaseService.ts with matching public symbol (unless replaced by RTK Query endpoints). Redux: domain.slice.ts. Config: domain.config.ts. Schemas/contracts: domain.schema.ts/domain.contract.ts only while responsibilities genuinely differ. Pure helpers: descriptive camelCase; do not mix kebab-case for the same category. CSS: Component.module.css. Avoid vague names such as helper.js, common.js, utils.js or manager.js without a bounded responsibility.
- index.ts re-exports only a deliberate module public contract. No React rendering, initialization, business logic or broad wildcard barrel. Single-purpose files need no mandatory enclosing folder/index. Keep existing colocated component folders where they own styles or private implementation.
- Prefer explicit named imports and public symbols. Default export for a principal route view/layout, named exports for multi-symbol modules and hooks. Direct route component imports retained; lazy-loading only at justified, measured boundaries. Across src modules prefer ~/... after IDE and tooling resolution is verified; use relative imports for same module and direct Node-consumed pure modules where required. No parallel aliases.
- Organize imports consistently (external dependencies, project dependencies, local modules, styles). Consistent indentation, spacing and line breaking. Prefer readable control flow over nested ternaries or dense JSX, but don't extract a function just to reduce line count.
- UI primitives do not own business API/session logic. Views compose their domain UI; feature-local components/hooks stay local until demonstrated cross-feature reuse. App owns composition, routes own matching/rendering, Redux owns shared client state, server-query library owns ordinary server state, schema owns validation, services/transport own network boundaries. Do not duplicate server authorization in client guards; never cache proof as authentication.

## Requirement tracker

| ID | Requirement | Acceptance evidence |
|---|---|---|
| ARC-01 | Inventory and ratify naming, extensions, folder and export rules | Every tracked source path classified; chosen conventions documented with explicit exceptions |
| ARC-02 | Import/export and IDE resolution | No broken imports or unintended cycles; Ctrl+Click resolves declarations; Vite and Node scripts resolve required paths |
| ARC-03 | Folder ownership and module boundaries | Review app/core/hooks/views/components/layouts/services/redux/config/routes; no unjustified cross-layer dependency |
| ARC-04 | Route composition and navigation | Public/private route declarations remain explicit; only one matching/navigation authority; preserve browser history, session guards and proof routes |
| ARC-05 | View/component cohesion | Review Profile/onboarding, StepUpFields, team/workspace and auth; split only independent responsibilities; preserve forms, styling and behavior |
| ARC-06 | Hooks, helpers, contexts, indexes and dead code | Exact caller/dependency audit including dynamic imports and tools; remove obsolete exports, unnecessary wrappers and compatibility layers |
| ARC-07 | Coding standard and static tooling | ESLint and React Hooks rules; Prettier; IDE alias configuration; review diagnostics rather than silence them; no new CI required |
| ARC-08 | Type-system migration | TypeScript selected as target; TS-01–12 track implementation; no speculative wholesale rename |
| ARC-09 | Documentation consolidation | Current standard references one agreed source structure; superseded decisions explicitly identified |
| LIB-01 | HTTP client baseline | Retain native Fetch; verify same-origin, Origin, redirect, timeout/cancellation, headers, errors and path restrictions; reopen only for demonstrated value |
| LIB-02 | RTK Query pilot | One ordinary read domain first; session-scoped keys, invalidation, cancellation and logout cleanup; no proof/auth evidence from cache |
| LIB-03 | React Hook Form pilot | One form migrated with native field semantics and server errors; no duplicate field state |
| LIB-04 | Zod schema/response contract pilot | Preserve Unicode byte/rune limits, IDs, status and identity invariants; no duplicated schema and old decoder for same responsibility |
| LIB-05 | i18next evaluation | Preserve EN/VI resource parity, keys, interpolation and loading; eliminate old engine only when callers migrated |
| LIB-06 | Radix UI and Lucide evaluation | Adopt only controls/icons with real benefit; preserve Postman-inspired UI and accessibility |
| LIB-07 | Developer tools | Coordinate with ARC-07, one lint/format/type-resolution configuration; lock dependencies reproducibly |
| LIB-08 | Replacement closure | Remove displaced implementation and unused dependencies; no indefinite dual runtime |
| LIB-09 | Verification | Build, existing checks, manual browser flows, security invariants, bundle/request evidence; distinguish source implementation and runtime acceptance |

Technology decisions recorded in ED-01–09; implementation and acceptance remain OPEN. ARC-10–19 are subcriteria of ARC-01–09, not a second workstream. Observations are not proof of completed review.

## Detailed source review criteria

| ID | Parent | Acceptance |
|---|---|---|
| ARC-10 | ARC-01 | Naming: same module role uses same rule; explicit exceptions |
| ARC-11 | ARC-03 | File responsibility: each file owns coherent behavior, not an arbitrary function dump |
| ARC-12 | ARC-07 | Internal code: readable import/state/handler/render order, consistent format |
| ARC-13 | ARC-05 | Domain cohesion: review onboarding/profile, ChangeEmail, TeamPage, authentication |
| ARC-14 | ARC-02/06 | Public contract: exports and index files have actual callers |
| ARC-15 | ARC-03 | Directory boundary: pure helpers not in generic hooks, private logic near owner |
| ARC-16 | ARC-08 | Type/schema consistency: inference where appropriate, no duplicate declarations |
| ARC-17 | ARC-02/03 | Dependency direction: inspect cycles and cross-layer imports |
| ARC-18 | ARC-02 | IDE traceability: Ctrl+Click, Find References, Rename Symbol |
| ARC-19 | ARC-06/LIB-08 | Cleanup: eliminate displaced code, wrappers and empty folders |

## TypeScript migration tracker

| ID | Scope | Gate |
|---|---|---|
| TS-01 | Compiler, tsconfig, package/lockfile | Compatible dependencies installed; local typecheck command |
| TS-02 | Alias, module resolution, build/scripts | Vite, IDE and Node-consumed files resolve; update path-sensitive tools deliberately |
| TS-03 | HTTP, error, identifier, session types | Preserve runtime invariants; no unchecked external JSON casts |
| TS-04 | Redux store/slices/hooks | Inferred RootState/AppDispatch and typed hooks |
| TS-05 | Config/router/navigation | Typed direct route declarations; preserve URL/proof/session behavior |
| TS-06 | API and schema | RTK Query/Zod pilot; no parallel server state owner |
| TS-07 | Shared components | Native props, events/ref, accessibility |
| TS-08 | Forms | RHF/Zod pilot; field errors, cleanup and draft ownership |
| TS-09 | Views/layouts/providers | Migrate screen by screen with coherent modules |
| TS-10 | Resources and configuration | EN/VI and environment types; no secrets in browser |
| TS-11 | Cleanup | No replaced JS/JSX implementation left; disable allowJs for application source, documented tooling/vendor exceptions |
| TS-12 | Acceptance | Strict typecheck, existing checks, lint, build and manual runtime; disclose blockers |

## Full source target

[FE-06 target architecture and source structure](../engineering/FE-06-SOURCE-TARGET.md) is the required architectural destination selected for this project session. It defines the top-level layers, representative TypeScript modules, ownership, naming and acceptance rules. Do not preserve the old tree merely by changing extensions. The prior 331-file mapping remains historical inventory in Git, not the target; record actual path-level changes during migration and reconcile them at ARC-01/03/06 and TS-11 closure. No empty scaffolding, duplicate owners or mandatory unused files.

## Execution order and first checkpoint

FE-06.00 / ED-01–09 target decisions recorded. Next: **FE-06.01 Foundation (TS-01/02 + ARC-01/02/07 + LIB-07)**. Inspect installed tooling constraints, choose compatible versions from package metadata, commit reproducible npm lockfile, configure TypeScript strict incremental migration and IDE alias, ESLint/Prettier with bounded adoption, establish local commands and actual baseline diagnostics. Do not bulk rename or format the entire tree in this checkpoint.

Then TS-03/04 core and store; LIB-02/TS-06 ordinary server-state pilot (e.g. non-proof notification preference read); LIB-03/04/TS-08 form/schema pilot; TS-05/07/09 with ARC-03–06/10–19 domain migration and route review; TS-10 with LIB-05/06 conditional UI/i18n pilots; TS-11/12, ARC-09, LIB-08/09 closure. Evaluate the result of each pilot before expanding; preserve actual source checkpoints, record path moves and verification, no duplicate owners indefinitely. Existing S07 backend work remains paused.

## Constraints and acceptance

No backend/database refactor, schema change, new CI, or new test-suite expansion solely for this task. Preserve existing checks and adjust only where an intentional architecture contract changes. Record file moves, imports, deleted code, dependency changes and actual verification. Never persist credentials/proofs in Redux or server-query cache, retry unsafe writes automatically, or weaken session/Origin checks. Do not claim performance gains from line counts. Run local build/static checks where available and report blockers. Manual regression: Sign Up/verification, Sign In, Google, Continue/switch account, onboarding/profile, password reset/change, active sessions, team/workspace, loading/errors and EN/VI.


## Implementation checkpoint FE-06.01-A — tooling configuration

Source configuration added: package.json declares TypeScript 5.8.3, ESLint 9.39.1, typescript-eslint 8.46.4, React Hooks plugin, Prettier and types; strict incremental tsconfig replaces jsconfig; Vite config moves to .ts and report script follows; local typecheck/lint/format commands added. Existing JS is allowed temporarily without checkJs; migrated TS is checked strictly. React hook rules apply to JS and TS; recommended TS rules start with migrated files. No wholesale formatting or CI added. npm registry DNS unavailable (EAI_AGAIN) in the execution environment: installation, generated package-lock.json, dependency audit, lint/build and full typecheck remain OPEN. Versions selected as a proposed compatible pinned tooling baseline, not a verified installed dependency graph. Use npm install in frontend to generate the real lockfile; do not fabricate it. TS-01/02, ARC-07 and LIB-07 PARTIAL.

## Implementation checkpoint FE-06.01-B — native UI contracts

Migrated Button, Input/Checkbox/Radio, Textarea, Select, Anchor and Form to .tsx with native React ComponentPropsWithRef types. Button has explicit variant/size/layout contract, same styling and runtime behavior. Existing JS public entries remain transitional so all consumers resolve; updated direct InputField imports. Removed the six replaced JSX implementations. Existing architecture source scanner and trace script now include TS/TSX. InputField polymorphic props, FormActions and other components remain pending. No claim of full build or typecheck; installation still blocked by npm DNS. TS-07 PARTIAL.

## Implementation checkpoint FE-06.02-A — ordinary server state/schema pilot

Notifications read moved from useScopedRead/notificationService.preferences to RTK Query endpoint in redux/api/notification.api.ts with one baseApi, session+route scoped arguments, zero unused cache retention, fresh read on mount, reset on selectSession, and existing transport signal. Raw response fields are projected through Zod 4 schema in schemas/notification.schema.ts, raw errors are not cached. The old notification contract is removed; existing mutation acknowledgement test checks deep equality because schema returns a parsed projection. Notification writes remain explicit exclusive operations via notificationService.update; no retry or cached authentication. Confirmed mutation snapshot updates only the current ready query; failed acknowledgement triggers a fresh read. Store, UI and existing architecture rule adjusted. LIB-02/04 and TS-06 PARTIAL (source pilot only), not a full server-state migration. npm registry still inaccessible; package install, lockfile, typecheck, existing checks and browser review required. Other domain reads and forms are unchanged.

## Implementation checkpoint FE-06.02-B — form pilot and route declarations

CreateTeam now uses React Hook Form and Zod resolver instead of local field state/useFormValidation. Shared workspace name invariant remains one pure rule during the TeamProfile migration; old createTeamRules export removed. No other forms migrated yet. Public/private route declarations are now .ts with typed direct bindings; group-specific rendering remains in separate lazy TSX entries so layout/provider lifetimes and group loading are not flattened. AppRoutes.tsx owns collection selection; index.ts only re-exports. Route diagnostics now distinguish binding source from lazy build entry. ARC-04, LIB-03 and TS-05/08 PARTIAL. Package versions are declared; no installed dependency graph, typecheck, build or browser validation available. Verify all callers, and resolve any inferred JS boundary types in the next strict migration checkpoint.

## Implementation checkpoint FE-06.02-C — migration consistency

Existing architecture checks now recognize .ts/.tsx module entries and component ownership; route composition references the canonical route type instead of redeclaring it. Notification refresh guards uninitialized query state; CreateTeam breadcrumb follows the combined submission state. Current source includes initial tooling, six migrated UI implementations, one RTK Query/Zod domain and one RHF form, plus separated route declarations. Remaining: actual lockfile and installed dependency verification, complete core/Redux typing, remaining schemas/forms/services, app/layout/view migration, optional UI/i18n libraries, comprehensive caller/entry cleanup and runtime/build acceptance. No new test suite or CI. Do not mark FE-06 complete. Next acceptance prerequisite is registry access and local dependency/typecheck/build diagnostics before broad migration.

## Implementation checkpoint FE-06.03-A — typed HTTP boundary

Migrated http.config and all five core/http modules to TypeScript with unknown response values, explicit request options and transport discriminants, typed errors and runtime guards. Removed old JS implementations; scanned 280 other frontend JS/TS source/tool paths for affected imports and synchronized references. Preserved native Fetch, same-origin cookie transport, Origin/referrer behavior, path checks, timeout/cancellation and Retry-After. The selected target structure remains authoritative: core/http owns transport, schemas own runtime validation, Redux owns ordinary server state. TS-03 and LIB-01 source migration PARTIAL. No dependency installation, full typecheck, build or browser acceptance claimed.

## Implementation checkpoint FE-06.03-B — workspace forms converge

TeamProfile now uses RHF and the shared workspace Zod schema (createTeamSchema extended for tagline). Removed its old teamProfileRules and duplicate useState field owners; preserved owner-only UI admission, TeamPage scoped mutation, existing normalization, character counter, and disabled controls. Remaining invitation/confirmation forms and pure validators still serve existing callers. This is a source migration, not runtime acceptance. No new libraries, layers, backend or database changes. LIB-03/04 and TS-08 remain partial.

## Implementation checkpoint FE-06.03-C — typed composed controls

InputField and FormActions are now TSX; deleted their previous JSX implementations. InputField uses discriminated native control props so input, textarea and select each retain their own event/ref types, with shared label/error/description accessibility. FormActions consumes the existing ButtonProps variant contract. Public JS entries remain transitional to avoid breaking unconverted consumers. No new dependency or UI redesign. Typecheck/build still pending; TS-07 partial.

## Implementation checkpoint FE-06.03-D — typed Redux foundation and session storage

All four Redux slices, store and hooks are now TypeScript. RootState derives from the combined reducer, AppDispatch/AppStore from the actual store, and React Redux withTypes provides canonical typed hooks. Renamed core/session/session-store.js to sessionStorage.ts; SessionRecord metadata is runtime-validated from unknown, remains credential-free, and keeps the same storage keys and fallback behavior. Account/session profile types temporarily reuse existing wire JSDoc contracts pending schema migration; message descriptor types remain colocated with the existing i18n owner. Preserved store isolation, session selection cache reset, candidate revision checks, operation/error scoping, and navigation state. Scanned 278 other frontend JS/TS/tool paths for renamed imports and updated affected callers; adjusted the existing architecture check to distinguish the sessionStorage.ts module path from direct browser storage access. No parallel old store/slice/storage implementations retained. TS-03/04 source migration advanced; full compiler, dependency installation/lockfile, browser verification and caller migration to typed hooks remain OPEN. No new dependencies, backend or database changes.

## Implementation checkpoint FE-06.04-A — canonical session and account schemas

Moved session and account response validation from services/contracts JS to schemas/session.schema.ts and schemas/account.schema.ts. Session, User, ProfileResponse and ConfirmedProfile types derive from Zod rather than parallel JSDoc wire definitions. Kept positive ID/int64 checks, dates, selected-session list identity, current-session restore, revocation counts, and credential exclusion on sign-in-required acknowledgements. Account export/history use loose objects to retain server-provided document fields; profile/session schemas project declared fields. Central decodeSchema uses a generic error without leaking validation payloads; notification uses the same helper. Updated direct callers and existing assertion semantics for parsed objects. No new dependency, runtime/build/typecheck not verified. TS-06/LIB-04 PARTIAL; account/session service implementation and session runtime are next. Target directory model unchanged.

## Implementation checkpoint FE-06.04-B — typed session runtime and metadata

core/session now contains sessionStorage.ts, sessionRuntime.ts, rememberedAccounts.ts and teamSelection.ts; config/session.config.ts moved with its callers. Runtime operations are injected and typed generically against session/profile identity, not dependent on React, Redux or service modules. Pending inspection deduplication, fresh confirmation, revocation evidence, monitor coalescing, activity cadence and cookie issuance semantics retained. Remembered metadata is projected from unknown storage data to known non-credential fields, preserving legacy entries without IDs; no authentication reliance on it. All four previous JS implementation paths removed, known callers and existing session-inspection imports updated. No new package. Full source/build/runtime checks remain OPEN.

## Implementation checkpoint FE-06.04-C — typed session and account services

Migrated sessionService and accountService to .ts with explicit session IDs, shared RequestOptions, backend-derived request shapes and schema-inferred responses. Session acknowledgements are validated in session.schema.ts; exact email matching stays in the owning account operations. Retained explicit security operations outside RTK Query cache. Updated inspected direct/dynamic callers in app bootstrap/controller/actions and account/security views; removed the two old JS implementations. No new dependencies or new service layer. Registry DNS still blocked (npm ping returned EAI_AGAIN), so installed dependency graph, lockfile, full compiler/build and runtime checks remain OPEN. TS-06/LIB-04 partial; other services, auth/MFA/workspace contracts and broader UI migration remain.

## Implementation checkpoint FE-06.04-D/E — typed authentication/security

Migrated authService.ts and mfaService.ts, schemas/auth.schema.ts and schemas/mfa.schema.ts; removed their old service and decoder implementations, updated inspected callers and existing checks (including stale sessionService import in api.test.js). Zod validates cookie issuance, registration timing/status, recovery/reauth acknowledgements, OAuth start and MFA status; a pending MFA response remains untrusted until browser-token binding in core. Registration delivery retains the existing two-stage validation and raw error handling for 503. Migrated all six core/security modules to typed camelCase .ts names (authLinks, mfaEnrollment, mfaFactor, mfaLogin, password, registrationProof), along with shared core/validation/text.ts. Preserve immediate callback URL scrubbing, single-use attempt removal, age checks, browser proof storage lifetime, local QR parsing, canonical recovery-code validation, and password rune/byte limits. ES2024 type-library declarations are needed for the existing String.isWellFormed() checks; target remains ES2022, no new browser polyfill. No new dependencies, backend, database or CI changes. No full typecheck/build/browser acceptance; registry still inaccessible from this environment. Remaining: verify all caller paths with build, migrate workspace contracts/services, ordinary server-state and forms, routing/layouts/views and remaining cleanup.


## Implementation checkpoint FE-06.05-A — declarative ordinary-read API contract

Replace fakeBaseQuery and the notification endpoint's manual queryFn with one typed RTK Query BaseQueryFn for authenticated GET requests. The adapter calls the existing api.session(sessionId).get and forwards the cancellation signal; native Fetch, URL admission, session selection, transport and timeout rules are unchanged. The endpoint declares only its URL, explicit session ID and canonical Zod responseSchema. RTK Query 2.8.2 source at tag v2.8.2 (endpointDefinitions.ts and createApi.ts) confirms responseSchema and catchSchemaFailure support; global schema failure conversion returns only unexpected_response without raw issues. Keep the original sessionId/scopeKey cache arguments, keepUnusedDataFor: 0, existing caller refresh/reset rules and explicit mutation acknowledgement service. No generic retries, auth proof cache, new packages or HTTP implementation. The GET-only pilot deliberately does not generalize mutation semantics or parameter serialization until a real endpoint requires it.

Programming model decision: preserve Native Fetch for transport, prefer library-owned declarative endpoint/schema contracts over repeated handwritten queryFn/try-catch, and evaluate competing libraries only against concrete replacement value, security invariants, code traceability and measured bundle/runtime evidence. No Axios/Ky/OpenAPI dependency added. Rechecked npm ping in the execution environment: EAI_AGAIN; direct GitHub git transport also failed DNS. Connector-based source checkpoint only; package lockfile, installed compiler, lint, production build and browser verification remain OPEN. Next acceptance gates: verify notification valid/invalid response handling, cache isolation across session/scope, cancellation, refresh after mutation and no sensitive response in errors; run actual dependency installation, typecheck and build before expanding the read pattern. LIB-01/02/04, TS-06 remain PARTIAL.


## Implementation checkpoint FE-06.05-B — workspace wire schema consolidation

Replace workspace response predicates in the existing services/contracts/workspace.contract.js with composable Zod schemas and the shared decodeSchema error boundary. Preserve bounded string IDs, allowed roles, separate list/detail invitation shapes, unique workspace/member/invitation IDs, exact requested workspace identity, mandatory team access expiry for team detail, optional access acknowledgement expiry, and action-specific mutation status. Use looseObject to preserve existing wire fields for current direct callers; this is not permission evidence or a cached workspace API. Parsed objects are no longer required to have reference identity with input; the existing workspace contract checks now compare values. No new packages, retry behavior, cache, service wrapper or backend changes. Keep the existing import path for this source-only checkpoint: the available code search covers main, not dev, and the full caller graph cannot be verified via local clone (DNS failure). Final relocation to schemas/workspace.schema.ts and typed workspaceService migration remain open, not a second implementation.

Rechecked npm ping --fetch-retries=0 --fetch-timeout=5000 and git ls-remote against GitHub: EAI_AGAIN / could not resolve host. Node 22.16.0 and global TypeScript 5.8.3 available, but package graph is not installed. No package-lock generation, full compiler, existing checks, build or browser verification claimed. Verify current source before expanding; LIB-04/TS-06 partial.


## Implementation checkpoint FE-06.05-C — typed workspace operations and canonical domain schema

Consolidate workspace form and wire schemas in schemas/workspace.schema.ts, type the six existing service operations in services/workspaceService.ts, and remove the displaced JS service and workspace.contract.js. Use existing Zod inference for team form values, member role and invitation action; use a discriminated request union for workspace commands based on the inspected Team and PersonalWorkspace call sites (rename, profile, invitation, membership, transfer, leave/delete and grant revocation). These types are frontend compile-time constraints, not server authorization or new runtime request validation. Preserve the existing HTTP methods, paths, body forwarding, explicit session ID, AbortSignal, response decoders, field passthrough, ID matching and team-access expiry rules. Do not cache team admission, proof-bearing operations or commands in RTK Query. Change the schema's internal validation import to a relative path so existing Node source checks can resolve it.

Updated TeamPage, PersonalWorkspace and the existing workspace-contract check; no compatibility barrel or parallel service. Inspected targeted application, team/workspace view, route, hook, service, tooling and existing check paths, using the historical source inventory and compare results to guide selection. This is not a full current-tree caller audit: connector search is default-branch-only, larger batch reads hit the tool call limit, and local git clone/ls-remote failed DNS. npm ping also returned EAI_AGAIN in this checkpoint; no lockfile, full compiler, lint, build or runtime acceptance claimed. Recheck all imports and manual Team/PersonalWorkspace read, create, change, invitation, grant acquisition, transfer and deletion behavior before broadening the migration. TS-06/ARC-02/03/LIB-04 remain partial. No new package, backend, database, test suite or CI.


## Implementation checkpoint FE-06.05-D — remaining service contracts

Move notificationService and publicProfileService to TypeScript. NotificationUpdate is inferred from the existing Zod schema; the write still uses the exact projected body, explicit session ID, acknowledgement validation and existing route-scoped refresh/reconciliation. No mutation retry or RTK mutation cache added. PublicProfile has an isolated schema in schemas/publicProfile.schema.ts, validates all six previously required strings and exact normalized username, and projects only the six fields consumed by the public view. Preserve encoded URL, optional AbortSignal, HTTP status handling and public profile privacy feedback. No import of account/session schema in the public service, no generic service factory. Public profile now uses the existing Zod dependency at runtime; verify the lazy public-route chunk and compressed size before making a performance claim. No new package.

Remove old JS service paths; update the identified Notifications, PublicProfile and api.test.js callers. Targeted caller inspection included those views, application account actions, account/scoped-read hooks, public route entry, route checks, architecture check and build/trace scripts. Full current-tree caller audit remains open. Rechecked npm ping --fetch-retries=0 --fetch-timeout=5000 (EAI_AGAIN) and git ls-remote (could not resolve github.com); Node 22.16.0 and TypeScript 5.8.3 available, but no installed frontend dependency graph. No lockfile, full compiler, lint, build or browser acceptance claimed. TS-06/LIB-04 partial until verification. Next prioritize app/provider/hook ownership and typed consumers after dependency verification; no new CI, backend, database or test suite.


## Implementation checkpoint FE-06.06-A — typed application startup boundary

Migrate App.tsx, app/bootstrap.ts and app/initialPage.ts with one inferred AppRuntime contract from bootstrap and consumed-proof types from authLinks. The pure initial route selector takes a typed startup selection, candidate flag and readonly protected-page list. Keep route precedence, remembered candidate handling, exact session restoration and per-mount store construction; normalize absent requested route/team identifiers to null. Keep main.jsx as the synchronous entry: public route detection, immediate proof URL scrubbing, parallel language and lazy module loading, and fail-closed error presentation are unchanged. App imports AppRuntime as a type only; bootstrap remains invoked by main, preserving the existing lazy boundary. No new provider, context, state owner or dependency.

Update main dynamic imports, initial-page check, the existing bootstrap ownership assertion (allow only the App type import), and build-report entry paths. Remove the three superseded JS/JSX modules. Reviewed startup, session controller, proof context, routing, Redux, existing checks and report scripts; full caller graph is not verified. Actual npm ping in the execution environment returned EAI_AGAIN; dependency installation/lockfile, typecheck, lint, build and browser verification remain open. TS-09/ARC-02/03 partial. Next inspect provider and hook responsibilities and migrate typed consumers without duplicating session state. No backend/database/CI changes.


## Implementation checkpoint FE-06.06-B — application state integration and source consistency

Use the canonical typed Redux hooks in ApplicationProvider, application context, session controller, route navigation, operation hook, session runtime hook, account scope, GoogleAccountProvider and EmailChangeProvider. Keep existing selector subscriptions and store snapshot semantics; no new state owner, context, provider or dependency. Fix the two obsolete MFA import paths in PersonalWorkspace. Export the RequestOptions type through the public HTTP api.ts entry and update six service consumers so the existing request.ts internal boundary is not violated by external type imports. Remove the obsolete services/contracts allowance from the existing architecture rule, as its known contract implementations have moved to schemas. No intended change to actual transport, session admission, route revision, operation scope, proofs, caching or mutations.

Targeted provider/controller/hooks and security/workspace callers inspected. Actual npm ping returned EAI_AGAIN, and git ls-remote could not resolve github.com. The complete source import graph, compiler, existing checks, lockfile, lint, build and browser acceptance remain open. The provider/context command contracts and full migration of typed consumers remain pending (TS-09/ARC-02/03/06); this checkpoint deliberately keeps the existing JS module paths rather than introducing compatibility wrappers or broad unverified changes. No backend/database/CI change.


## Implementation checkpoint FE-06.06-C — operation, navigation and scoped read contracts

Define generic operation result, operation admission and handler contracts in useAction; retain a single Redux thunk-backed operation lifecycle and transient closure-owned inputs. Type the existing application/route/verification contexts in place with JSDoc inference rather than introduce wrapper files. Define the route option contract, callback proof union, generic scoped read and account read contracts; initialize read callbacks explicitly and guard missing account/reader before any dynamic service load. Keep the existing session/route revision, abort, error reconciliation, proof cleanup and refresh/accept semantics. Handle non-object errors safely before reading retryAfter. Synchronize typed Redux access in route composition, workspace layout and notification view. No new dependency or backend change.

Per user direction, prioritize production implementation and source consistency; do not add or run tests, CI or Actions. Existing JS paths with broad callers remain transitional; JSDoc contracts expose types to TS consumers but checkJs is still disabled. Full source-tree review and conversion, compiler/build/runtime acceptance remain open. No claim that all FE-06 requirements are completed.


## Implementation checkpoint FE-06.06-D — typed application commands and routing

Migrate the three existing application action modules to camelCase TypeScript (authActions, accountActions, securityActions), keeping their actual lazy execution and proof/current checks. Derive input types from existing service signatures, session metadata and auth-link readers, rather than duplicating wire interfaces; retain explicit record and scope checks. Migrate useRouteNavigation and useOperationFeedback to TypeScript, preserve React Router history, Redux revision ownership, scoped error reconciliation and cooldown behavior. Synchronize identified dynamic imports, route context and application provider references; remove five superseded JS modules. No new dependency, cache, wrapper, state owner, backend or database changes.

Code-first implementation only per user direction. No new tests, test runs, CI configuration or manual Actions runs. Source-only checkpoint; full current-tree caller audit and local compiler/build/runtime acceptance remain open. The remaining JS contexts and hooks are still transitional; this does not close FE-06.


## Implementation checkpoint FE-06.06-E — canonical typed operation and read hooks

Replace seven JS hooks with TypeScript: useAction, useScopedRead, useAccountRead, useAccountScope, useRouteAction, useMFAStatus and useMountedRef. The existing operation thunk retains exclusive admission and finally cleanup; operation results have a generic discriminant and stale sentinel, while sensitive inputs stay in closures. Fresh scoped reads retain attempt identity, abort, refresh and acknowledgement gates; account reads still guard session and route scope and load the service only when admitted. Update the identified application, hook, Account, Security, Team and Workspace callers and remove superseded JS files. Keep the session-controller and authentication feature hooks transitional. No new abstraction, package, backend, test, CI or Actions change. Source-only checkpoint; full caller graph, compiler and runtime acceptance remain open.

## Active execution order (rebaseline)

The active engineering sessions are now [R00–R09](../engineering/FE-06-REBASELINE.md). The prior sequential FE-06.06 checkpoints remain historical implementation evidence; do not extend them as an independent migration workstream. ARC/LIB/TS acceptance requirements remain unchanged.

## R00 / R01-A — route content ownership

Record the rebaseline and consolidate duplicate verification-provider mounting, startup proof read, lazy/error boundary and child Outlet composition in routes/RouteOutlet.jsx. Both layouts now render their own shell/frame and supply the existing exact reset key to the common route content owner. Keep provider-entry key outside the per-screen key to preserve registration/recovery multi-screen lifetimes. AuthLayout removes its local displayPage alias usage (equal to viewPage) and uses canonical Redux selector hooks. Preserve direct imports, lazy entries, authorization checks and proof ownership. No new package, test, CI or Actions operation. Source-only; full caller and runtime verification deferred. R01 remains open.


## R01-B — navigation state and commands

Keep React Router as browser history owner and Redux as internal page/team/revision owner, because transient proof screens and restoration must not be restored from URL history. Remove the mirrored route snapshot and viewPage/displayPage aliases from NavigationContext. selectViewPage derives the render page from Redux's current navigation/session state, with the same private-page restoration gate. Command-only consumers use useNavigationActions; route-dependent consumers retain useNavigation with explicit Redux subscriptions. Stable command context contains existing live accessors and navigation commands, not credentials or another state store. No claim of measured rendering improvements. Remove the layout presentation re-export from route metadata; adjust only the existing check's import to its actual owner (no new test or test logic). Keep direct bindings, keys, POP handling and route admission unchanged. No new packages, no test/CI/Actions runs. R01 still open: review route config/binding duplication and remaining provider coordination; full import graph and local runtime acceptance deferred.


## R01-C — canonical route definition and bindings

The 20 public and 25 private route bindings now refer to one canonical configuration object through `route: routePublic.signIn` (or the private counterpart), plus direct component and layout references. Eliminate the paired id/renderPath property declarations and their mismatch risk, without a route factory, second registry or eager import of view code in config. Keep the existing JS config path to avoid a broad rename; define its shared RouteDefinition contract using JSDoc and infer the specific route inputs. The binding type uses that contract. createRoutes reads id/renderPath from the referenced definition, validates canonical identity, retains collection completeness and duplicate checks, then emits native React Router RouteObject[] once per lazy collection. Durable path and transient renderPath semantics remain distinct. AppRoutes, RouteRenderer and RequireGuest subscribe to the exact Redux selectors they need instead of acquiring navigation commands. Update trace-ui.mjs lexical binding lookup and the source-target example. React Router v7 useRoutes accepts RouteObject[] and an explicit render location (https://api.reactrouter.com/v7/functions/react-router.useRoutes.html). Preserve both lazy collections, existing MFA deferred modules, layout grouping, guest/session guards and browser history. No new packages or test/CI/Actions runs; source review only, full caller graph and runtime acceptance deferred. R01-D/E remain open.


## R01-D — lazy module ownership and shared preload dependencies

React.lazy already caches render-time loading and React Suspense/error boundaries own rendering feedback. Vite automatically preloads dependencies of dynamic imports in production; no manual asset-fetch or chunk-cache infrastructure is needed. Retain lazyFeature only for the shared Promise between explicit preloading and first render. Do not replace BrowserRouter/useRoutes with a data router solely to use route.lazy, because the current restoration/proof screens and independent render location require a separate behavioral migration. References: https://react.dev/reference/react/lazy ; https://vite.dev/guide/features#async-chunk-loading-optimization ; https://reactrouter.com/api/data-routers/createBrowserRouter .

Move the two existing deferred MFA view descriptors and their page mapping to routes/deferredViews.js. Both private route bindings and the collection loader reference these same descriptors, rather than private bindings importing the collection orchestrator. Preserve independent MFA chunks, source entries, public/private collection boundaries and authentication provider lifetime. The added module is an explicit shared owner for these two deferred views, not a new general lazy-loading framework. Consolidate route collection, provider and deferred view selection in routeModulesForPage; prepareRoute and report-build now use the same list, including the restoration-loading entry. Keep responsive signup showcase separate from route preloading. Maintain proof scrubbing before asynchronous startup, no automatic retry, and error boundaries. No package, tests, CI or Actions changes. Static source/diff review only; actual chunk graph and performance measurements deferred. R01-E remains open.


## R01-E — application composition and session ownership

Reduce ApplicationProvider's responsibility instead of introducing a new provider/controller hierarchy. The existing session controller owns empty-chooser reconciliation and binds its own Redux auth/feedback commands. Its subscription is a boolean derived from live route, operation and candidate state; the effect rechecks the store before redirecting. Remove the unused candidate subscription/return from useSessionRuntime and the controller's expired-state subscription/return. useOperationFeedback binds its existing Redux feedback and cooldown actions directly. The lazy expiry dialog owns its sign-in/sign-out commands and busy subscription, with a live expiry identity and busy guard before changing state; a small private rendering gate retains the existing deferred chunk and error boundary. ApplicationProvider keeps composition, navigation/proof lifecycle and session/operation wiring; it no longer relays auth/feedback/cooldown or dialog commands. Browser POP checks use the existing live Redux snapshot. Preserve startup, restoration, chooser admission, proof clearing, selection scope, and explicit operation admission. No new files, dependency, test, CI or Actions run. Source-only review; runtime, full caller graph and performance measurements remain deferred. R01-F is the remaining canonical routing cleanup.


## R01-F — canonical routing destination and restoration cleanup

Normalize unknown route IDs, missing/invalid team IDs and non-team parameters through one pure normalizeRouteTarget function before application draft cleanup, history commit and initial Redux state creation. Preserve known durable and transient URLs; invalid team destinations go to the workspace list, unknown route IDs to Sign In. Keep the canonical metadata lookup free of inherited object keys. Use the same visiblePage calculation in Redux, startup preload and navigation preload so private pages awaiting session confirmation select Loading consistently. Remove the local validTeamId alias (the native ID contract is used directly in location.js); use the existing canonical config renderPath in CreateTeam rather than a redundant lookup. Retain readPage, protectedPages re-export, pagePaths and other compatibility exports pending the full R09 caller audit rather than deleting uncertain consumers. R01 source checkpoints A–F are delivered; runtime acceptance, complete caller graph, compiler and build remain open. No new dependencies, test code, CI or manual Actions runs. Next R02 reviews HTTP/API implementation against the actual transport and contract requirements, not automatic library adoption.


## R00 alignment / R01-G — restore original route declaration and relocate ownership

Both original targets (source organization and technical architecture) are normative; see FE-06-SOURCE-TARGET.md §7. R01-A–F remain historical source checkpoints, not closure. R01-G restores all 20 public and 25 private bindings to `path: routePublic.signIn.renderPath`, direct component and layout, with a typed RouteBinding[] declaration. The typed RouteRenderer compiles native RouteObject[] per lazy collection and resolves canonical id/access by renderPath; check missing/duplicate/mismatched paths and preserve guest/session guards, layout grouping and render location. Replace generic compose.jsx with RouteRenderer.tsx. Move pages registry, derived route metadata, aliases and collection membership to config/routes.config.js; move normalizeRouteTarget and visiblePage to location.js and remove pages.js, not a re-export compatibility shim. Keep separate PublicRoutes/PrivateRoutes lazy entries and deferred MFA/public profile boundaries; direct declarations still do not import a second registry. Update identified app, Redux, routing, tools and existing test imports; trace-ui understands path binding. No new dependencies/test logic/CI or manual Actions. Config remains JS for this checkpoint pending coordinated typed rename, and other naming/ownership cleanup remains open. Source/diff reviewed; compiler/runtime/full recursive caller verification deferred.


## R01-H — typed configuration and navigation contracts

Replace routes.config.js, route.constants.js, runtime.js, routes/location.js and routes/context.js with routes.config.ts, route.constants.ts, runtime.config.ts, location.ts and navigation.context.ts respectively; remove the old files rather than maintaining alias wrappers. The route configuration infers concrete input objects and exposes a shared RouteDefinition and literal-derived RouteGroupValue/RouteAccessValue/RouteCollectionValue. The browser route matcher only includes durable paths with a defined string path; normalizeRouteTarget and readRoute expose explicit RouteTarget/MatchedRoute contracts with nullable team and unmatched page. NavigationContext has an explicit NavigationActions type inferred from useRouteNavigation, not duplicated independent commands or mirrored Redux state. Update RouteRenderer to use the canonical collection type. The navigation hook publishes its latest prepare/navigate callbacks in a layout effect rather than writing that ref during render; the POP effect includes its pathname dependency while preserving the existing key guard. No route IDs, URLs, layout assignments, guest/session guards, proof policy, or lazy boundaries intentionally changed. Update identified app, route, Redux, hook, view, layout, core and Node tooling callers and existing test imports. No new dependency or test logic, test/build/typecheck run, CI or manual Actions. Source-only inspection, no claim of complete runtime verification or full recursive tree proof. R01-I still needs review of route loading/public exports and remaining organization, and R03/R09 retain lifecycle and final caller audit responsibilities.


## R01-I — typed route modules, isolated public entry, and application entry

Complete the routing directory's TypeScript source organization without adding a new routing engine. Replace load.js with routeModules.ts, deferredViews.js with deferredViews.ts, public-entry.js with publicEntry.ts and RouteOutlet.jsx with RouteOutlet.tsx. Replace app/lazy-feature.js with a generic lazyFeature.ts and authentication/providers.js with providerModules.ts. The generic adapter shares an import Promise between preload and React.lazy; the route module preload list has only entry/load metadata, not a misleading uniform component props type. Keep the public/private lazy collection entry files and independent MFA descriptors because they preserve separate dependency boundaries and avoid private bindings importing the collection orchestrator. Collection descriptors are private to routeModules; index.ts remains the AppRoutes entry and must not statically re-export both route arrays (which would defeat the lazy split). Public profile matching returns a validated username and a single shared lazy descriptor, independent of authenticated App/store startup. Migrate main.jsx to main.tsx with explicit public/app branches, typed props, root existence check and synchronous proof consumption before async initialization. Type RuntimeBoundary props/state as required by the typed entry/outlet; preserve Suspense and error handling. Its existing JS public entry remains until R05 module-wide component migration. Update index.html, Node build/trace scripts, existing architecture check entry-path references and callers, without new checks or weakening assertions. Keep route IDs, URLs, session restoration and provider/reset keys. No new package, test code, test execution, build, typecheck, CI or manual Actions. Routing organization source checkpoint A–I delivered; compiler/runtime and final R03/R09 ownership/caller audit remain open. R02 next, beginning with actual HTTP/service inventory and explicit library/contract decision rather than automatic replacement.


## R02-A — current HTTP/API inventory and minimal client surface

Baseline 71da633b33e3af4e3359144a2d2645ac7f1ec0e0. Inspect the five core/http modules, http.config.ts, all seven services, baseApi/notification.api, registration proof/operation consumers and existing transport tests. This is a targeted source inventory, not a verified recursive caller graph or runtime result.

| Current owner | Actual responsibility | Disposition |
| --- | --- | --- |
| config/http.config.ts | /api/v1 prefix, 30s timeout, cookie issuance/selector header names and three issuance endpoints | Keep centralized; verify backend contract before changing |
| core/http/api.ts | Relative path admission, public/issuance/session client commands, readiness | R02-A narrow to actual GET/POST public, POST issuance, GET/POST/PUT/DELETE selected session; remove unused public PUT/DELETE and exposed PATCH; infer distinct client types instead of one broad exported HttpClient |
| core/http/request.ts | Full path normalization guard, same-origin Fetch, JSON, timeout/cancellation through body read, Retry-After/request ID | Keep native request owner pending R02-B comparison; no automatic retries |
| core/http/transport.ts | Discriminated transport and exact issuance whitelist; positive bounded int64 selector | Keep security boundary; do not duplicate headers in Redux or service |
| core/http/error.ts | ApiError, invalid-session and timeout classification, error-code normalization | Review request/error and RTK projection at R02-D |
| core/http/contract.ts | Primitive wire predicates, int64 IDs, sanitized Zod decoder | Shared across services, schemas, navigation, session and security; review placement without duplicating helpers |
| services/authService.ts (12 operations) | Register/resend/status/proofs/login/recovery/OAuth/reauth | Keep proof-bearing commands explicit. Register/resend raw successful responses still decoded by registration lifecycle; reconcile typed delivery contract at R02-E while preserving 503 delivery_failed body handling and cooldown |
| services/accountService.ts (13) | Identity/profile/read/history/export/password/email/delete/Google unlink | Distinguish ordinary reads from fresh restoreProfile and proof-bearing mutations; profile and restoreProfile deliberately have different response requirements despite shared URL |
| services/sessionService.ts (7) | Fresh session verification, activity/logout, sessions list/revocation | Never replace authentication evidence with cached data; sessions list candidate for R02-F/R03 |
| services/workspaceService.ts (6) | List/detail, create/access/change/invitation | Ordinary list/detail candidate for RTK Query; keep explicit sensitive commands and requested identity checks |
| services/mfaService.ts (7) | MFA status, completion/enrollment/recovery/disable | Fresh security checks vs ordinary status display; keep enrollment secrets outside cache |
| services/publicProfileService.ts (1) | Isolated public read + expected username validation | Keep isolated startup boundary |
| services/notificationService.ts (1) | Preference update with request/response agreement | Existing query endpoint owns ordinary read; review refresh/invalidation |
| redux/api/baseApi.ts | One session GET baseQuery, sanitized Redux error, RTK cancellation | Keep adapter over secure client; no duplicate fetch implementation |
| redux/api/notification.api.ts | One schema-validated notification query, session/scope key | Existing pilot; expand only with scope isolation and invalidation decisions |

R02-A implementation: one internal send function, public GET/POST methods, direct issuance POST (not a full five-method client reduced after construction), captured session GET/POST/PUT/DELETE. Keep apiPath and request-level normalized full-path check because they enforce different boundaries. Keep existing explicit method signatures, synchronous invalid session admission and readiness, issuance endpoint allowlist, cookie-only semantics, same-origin/redirect/referrer/cache/cancellation behavior. No new module or package; raw request HttpMethod no longer advertises unused PATCH. Reviewed actual service methods and selected tests; no production caller for removed methods identified. The existing tests were not edited or run, and unrelated pre-existing stale test imports were observed (issuance-contract.test.js references old services/contracts/workspace.contract.js). Record for final source closure; no claim that tests/build pass. R02-B compares native Fetch, Ky, Axios, RTK fetchBaseQuery and typed API generation with the established native-first preference, and decides based on replacement value. R02-C–G remain open. Compiler/runtime/full recursive verification deferred.


## R02-B — transport library decision and Promise contract

Baseline 6fa55b5b314f00e044bdef5c2eee18f896ccff67. Compare documented APIs against the actual five HTTP modules, seven service owners and installed RTK Query 2.8.2 (not against an unimplemented generic client). Documentation review, not an installed alternative or benchmark.

| Candidate | Useful native/library behavior | Remaining BDSPro-specific work | Decision |
| --- | --- | --- | --- |
| Native Fetch | RequestInit controls, JSON response access, AbortSignal.timeout/any, direct status/headers | Retain narrow commands, normalized-path guard, issuance whitelist, bounded captured session selector, safe errors/schema decoders | Selected; no extra dependency |
| Ky | Fetch-based JSON helpers, hooks, timeout and retry controls | Disable retries for this contract; preserve explicit selector/issuance/path checks, body cancellation, Retry-After/error projection; evaluate exact release if ever adopted | Not selected now; incremental convenience does not justify replacing transport |
| Axios | Configured instances, request/response transforms, interceptors, AbortSignal cancellation | Base URL is not path admission; preserve same-origin/redirect/referrer behavior on chosen browser adapter, error mapping and explicit selector. No current upload progress requirement demonstrated | Not selected |
| RTK fetchBaseQuery | RequestInit plus JSON serialization, baseUrl, prepareHeaders, timeout and RTK result/error structure | Existing proof/session commands would still need a standalone transport; replacing only reads duplicates request and error handling unless all callers share a verified adapter | Keep existing custom BaseQueryFn over api.session; no second transport |
| openapi-typescript / openapi-fetch | Schema-derived static path, method and payload types; typed Fetch client and middleware | Requires a maintained authoritative specification; static types cannot validate runtime responses, session identity or proof semantics | Evaluate at R02-E, do not install or generate speculative contracts |

Sources reviewed 2026-12-07:
- MDN Fetch: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
- MDN AbortSignal: https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal
- Ky upstream README (main, not pinned release): https://github.com/sindresorhus/ky
- Axios configuration and cancellation: https://axios-http.com/docs/req_config ; https://axios-http.com/docs/cancellation
- RTK Query: https://redux-toolkit.js.org/rtk-query/api/fetchBaseQuery ; https://redux-toolkit.js.org/rtk-query/usage/customizing-queries
- OpenAPI TypeScript: https://openapi-ts.dev/openapi-fetch/ ; https://openapi-ts.dev/openapi-fetch/middleware-auth

Chosen programming model: service commands for explicit proof/identity/sensitive operations, RTK Query for ordinary scoped reads using the same core. Native transport stays framework-independent from Redux; locale is read through existing i18n owner. No shared mutable session header, automatic retry, bearer handling or generic arbitrary headers. No extra transport file, package or dependency installed. No claims about alternative package size, performance or exact version compatibility without measurement.

Source changes: send() is async with an explicit Promise<unknown> contract, so a malformed path rejects via the same Promise interface as a network/HTTP failure (session client creation still validates the selector synchronously). RequestOptions is readonly; request.ts rechecks the composed AbortSignal after JSON serialization before calling Fetch. Preserve the original path guard, cookie/redirect/cache/referrer settings, timeout and post-headers/body cancellation checks. This is a focused source refinement, not a full R02-C/D closure. Modern browser support for AbortSignal.timeout/any and end-to-end behavior must be verified at acceptance. No test changes or test/build/typecheck/CI/manual Actions run.

Next R02-C: evaluate actual client/transport ownership, explicit service call signatures and public types; remove only redundant contracts. R02-D error lifecycle and safe Redux projection; R02-E authoritative API/schema contract; R02-F ordinary reads and cache ownership; R02-G displaced source cleanup.


## R02-C — typed HTTP programming contract and method admission

Baseline 2864087fe9904caba23b987cd3d1736da606b3f6. Keep the Native Fetch choice from R02-B. Inspect api/request/transport/contract/error, config, all seven services and RTK baseApi + notification endpoint, existing transport/architecture assertions. No new wrapper or second transport.

- http.config.ts owns the literal issuance endpoint tuple. api.ts derives IssuancePath from it (login, Google completion, MFA completion), and exposes ApiPath = `/${string}` for public/session methods. The API path type expresses a relative absolute-path shape, not URL security; the runtime apiPath and request normalization guards remain mandatory.
- transport.ts owns HttpMethod and enforces the existing actual client surface at runtime: public GET/POST, issuance POST with exact prefix + allowed endpoint pathname, session GET/POST/PUT/DELETE with validated selector. Unknown methods and unsupported public methods are rejected before Fetch even when JS bypasses types. Preserve same-origin cookie behavior, no bearer, captured session ID, and existing issuance error code.
- request.ts uses that single method type and rejects body-bearing GET/DELETE, matching facade signatures. Preserve readiness/health GET-only handling and composed cancellation. This intentionally tightens admission of unsupported direct internal request calls; no valid caller in the inspected set uses those shapes.
- Services use typed template literal paths for dynamic workspace, invitation, session and public-profile routes; retain encodeURIComponent, decoder calls and argument order. No change to endpoint URLs, payload fields, requested identity checks or valid response behavior.
- RTK SessionRead.url is the same ApiPath type rather than a separate unconstrained string. Notification endpoint retains its existing session-scoped GET behavior; no new cache or middleware.
- File ownership: retain config/http.config.ts and five core/http modules (api public command contract, request native fetch lifecycle, transport method/session admission, error classification, contract data predicates/decoding). No new files, no compatibility alias or extra client.

This is compile-time contract tightening plus runtime source checks, not a proof of complete URL security or runtime acceptance. Targeted caller inspection included all seven services and current baseQuery; full recursive caller graph, compiler and browser verification deferred. No test code changes, test/build/typecheck run, CI, manual Actions or dependency additions. R02-D next: classify cancellation vs HTTP error evidence, safe Redux error projection and error ownership; R02-E onward remain open.


## R02-D — canonical error projection and cancellation evidence

Baseline 355f49439734aa47e4cc27e0e7b470ae94dc0272. Inspected request/error/baseApi, operation feedback, i18n descriptor, scoped reads, session runtime and controller, registration/recovery/OAuth consumers, cooldown slice and existing API/session inspection assertions.

Changes:
- request.ts normalizes an aborted composed signal into a DOMException named AbortError, or TimeoutError only when the composed signal's winning reason is the request's own timeout reason. External abort reasons are arbitrary values and must not be forwarded as HTTP evidence (e.g. an object carrying 401/invalid_session). Use the same guard before serialization, after serialization, at Fetch rejection, after headers, at body rejection and after body. Native network TypeError becomes network_error without retaining raw cause. Do not replay requests.
- error.ts owns canonical code shape (lowercase ASCII identifier, 1–80 characters) for ApiError and requestErrorCode. A malformed exception message/code maps to unexpected_response; a missing code/message maps to network_error. Preserve recognized local Error(code) and plain normalized query errors. requestErrorStatus only exposes an integer 100–599, not a status attached to an AbortError/TimeoutError. Session invalidity excludes cancellation/deadline classifications even if a reason carries a 401-like shape. Keep the existing ApiError body, retryAfter and requestId for scoped registration delivery/reconciliation; do not persist raw errors in Redux.
- baseApi.ts consumes the same code/status projection; remove the second regex and integer check. No new state/cache, no raw response body or stack in the custom baseQuery's returned error.
- core/i18n/message.js consumes the same status projection and retains timeout feedback without HTTP status.
- Preserve Retry-After header parsing and existing safe integer deadline/max cooldown reducer, registration delivery_failed body behavior, real 401/invalid_session reconciliation, and no automatic retry. Do not treat a malformed/interrupted response body as a successful or authoritative invalid-session payload. Browser aborts still map to the existing network_error feedback key when an active consumer displays one; stale scoped reads remain suppressed by their owner. No new translation key or changed navigation behavior intentionally introduced.

Organization: same five HTTP modules; no added abstraction, dependency, new file or parallel error mapper. These checks harden the current code boundary, not backend authorization. Server error codes outside the canonical shape now receive generic unexpected_response feedback; known valid codes and HTTP statuses remain. Source review only; full error code/catalog audit, custom-abort and browser timeout behavior, TypeScript/build and runtime acceptance remain open. No new tests, no test execution, CI or manual Actions. R02-E next: authoritative Go wire contracts and response schema ownership, including registration delivery and OpenAPI feasibility.


## R02-E1 — backend-grounded registration wire contract and OpenAPI decision

Baseline 50f957633f1bac15884b800dd5206b9dd3b2cbdc. Read actual root router.go and registration.go at that revision (Go net/http ServeMux; no backend source changes), plus Makefile/go.mod. Verified registration handlers:
- POST /api/v1/auth/register: 202 verification_required with browserToken, expiresAt, resendUntil, retryAfter; 503 delivery_failed can carry the same newly issued proof and timing.
- POST /api/v1/auth/register/resend: 202 verification_required, or 503 delivery_failed with timing and no new browserToken. Preserve original browser proof; 429 Retry-After remains the HTTP boundary.
- POST /api/v1/auth/register/status: 200 account_verified receipt without timing or new proof; pending verification_required/verification_expired includes timing. OTP/link verification returns 201 user response without session issuance.
- Router also confirms existing workspace/session/profile/notification method paths and conditional MFA enrollment. This is route-level inspection, not complete handler-by-handler validation of all service payloads.

OpenAPI: checked root openapi.yaml, docs/openapi.yaml and api/openapi.yaml; unavailable at pinned revision. Go module and Makefile inspected do not establish a spec/codegen pipeline. No exhaustive repository-tree confirmation; do not assert no spec anywhere. Official openapi-typescript docs (https://openapi-ts.dev/introduction, https://openapi-ts.dev/openapi-fetch/) describe schema-based static generation. Choose no generated contracts/client until a maintained authoritative Go-owned spec is confirmed or approved during backend work. Keep Zod runtime validation regardless of future codegen. No invented spec or second HTTP client. Zod 4 safeExtend preserves base refinements (https://zod.dev/api?id=safeextend); existing dependency is 4.1.12, no upgrade.

Implementation: auth.schema.ts extends one refined registration timing schema, checks response status per operation and token on initial issuance, returns typed normalized numeric expiresAt/until/retryAfter/status. Pending status must contain valid timing; verified receipt retains only its status. authService.register/resend now decode successful payloads before returning; no unknown successful delivery values propagate to hooks. useRegistration applies already-decoded timing and retains original browserToken for resend/status; explicit 503 error branch decodes the failed delivery before updating state. AuthenticationProvider decodes 503 initial proof before begin, preserving route and failure feedback; no automatic replay, proof cache in Redux or session issuance. Keep browser-proof storage behavior unchanged. Existing decodeRegistrationTiming public helper remains for its established check; reconsider unused exports during R02-G. Two existing test fixtures/expected values adjusted solely to match the deliberately changed decoder contract, no new test cases or executions. Prior stale imports and other historic failures remain open. No backend, dependency, build, compiler, CI or manual Actions changes.

R02-E remains open for remaining domain schema/request contract review; do not claim all 47 operations verified. Next E2 inspect other Go response shapes (account/session/MFA/workspace/notification) and remove demonstrated mismatches before RTK migration.


## R02-E2 — Go/SQL domain response contracts, Workspace projection and MFA challenge

Baseline 030510b0b3e466c9ee23d0f80813dca1a619b713. Read pinned Go handlers profile.go, session.go, account_data.go, account_security.go, email_change.go, workspace.go, mfa_login.go, mfa_enrollment.go, notification_preferences.go, sqlc.yaml and db/query/workspace.sql (also inspected generated db/sqlc/workspace.sql.go; current SQL source takes precedence). Compare six frontend domain schemas, five domain services, public-profile decoder and relevant consumers. Scope is targeted; no claim all request/response fields across all 47 operations are verified.

Evidence and decisions:
- profile.go GET profile returns user, occupation, onboardingCompleted, details and session; public profile is an explicit public-field projection; save acknowledges profile_saved. Existing profile/restoreProfile split is intentional (fresh restoration requires current session; ordinary profile read is not authorization). Preserve existing profile default/details compatibility pending complete caller audit.
- session.go sessionResponse serializes int64 ID as string and explicit current/timing fields; sessionStatus, list and revoke acknowledgement align with existing schema; keep exact session identity reconciliation and no completed evidence cache.
- account_security.go and email_change.go confirm reauthToken/expiresIn, password_changed and email_changed with signInRequired. account_data.go uses raw SQL JSON for history/export; keep downloadable document preservation until actual SQL export shape is independently checked. No general account schema tightening without that evidence.
- notification_preferences.go confirms server-owned topic catalog, channel enum, boolean enabled, full preferences response. Existing notification schema projection and update acknowledgement match; do not duplicate topic allowlist in client.
- workspace.go and db/query/workspace.sql define list summary (id/name/kind/tagline/logoColor/role), detail workspace includes ownerID, members/invitations projected by SQL, team grant deadline present only for team detail; personal access requires owner. Mutation status and access acknowledgement correspond to schema. Change workspace wire schemas from looseObject to object: strip unknown fields before UI state/future query cache; enforce date-or-absent deadline with mandatory team date and owner on personal list/detail. Export inferred WorkspaceList/WorkspaceDetail types for forthcoming RTK endpoints. Do not replace backend permission/grant checks with client validation. Keep requested-ID decoder, no new cache.
- mfa_login.go writeMFARequired returns status, loginProof, expiresIn 300; mfa_enrollment.go returns generation/provisioningURI/expiresAt, recovery set stays outside Redux. Previously auth.schema accepted bare mfa_required until usePrimaryLogin. Extract existing core mfaLogin.ts proof validation into decodeMFALoginProof, used both by decodePrimaryLogin and mfaLoginChallenge; project status/loginProof/expiresIn and reject mixed credential/session fields including transport. Preserve opaque-token rules and existing maximum duration, then separately bind to browserToken and compute local deadline. No proof is placed in Redux. This is a specialized security decoder, not a second Zod schema with duplicated token rules.
- No new files/packages or generated OpenAPI artifacts. No backend modifications. Align existing issuance fixture with actual MFA response, fix its already stale workspace decoder import, and remove ownerID from list fixture (detail retains it). No new test cases or test runs, typecheck, build, CI or manual Actions.

Remaining: full account export SQL and MFA management/recovery/password-reset/Google handler review, complete error-catalog and caller checks still open. Do not mark whole backend contract audited. R02-F may start ordinary workspace/session reads using the documented projections; preserve team grant and session restoration freshness and handle outstanding wire review before migrating any affected sensitive endpoint. Source-only acceptance; runtime validation deferred.
