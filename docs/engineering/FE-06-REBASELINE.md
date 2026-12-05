# FE-06 — Rebaseline execution plan (R00–R09)

Status: ACTIVE SOURCE IMPLEMENTATION / RUNTIME ACCEPTANCE DEFERRED.
Rebaseline commit: 2cba69e16cc1a2437a0952992d5db633b775a6cb. Branch: dev. Preserve prior commits and the selected layered source target. This document supersedes the previous sequential extension-migration execution order, not the security constraints or accepted technology decisions in FE-06-FRONTEND-ARCHITECTURE.md. ARC/LIB/TS requirements remain the acceptance ledger; R sessions group existing requirements by engineering problem, not a new parallel requirement system.

## Evidence at rebaseline

The historical 331-path inventory plus Git compare (205 changed paths against the historical inventory commit) reconstructs 260 application JS/JSX/TS/TSX files excluding tests and vendor: 115 JS, 74 JSX, 59 TS, 12 TSX. This is a reconstructed inventory, not a full recursive tree verification. Only Notifications uses RTK Query; RHF is used in CreateTeam and TeamProfile. ApplicationProvider still owns several lifecycles (146 lines), useSessionController 318 lines, 18 hooks remain. Type migration is progress, not architecture closure.

## Sessions and deliverables

| Session | Engineering problem and required source outcome | Existing requirements |
| --- | --- | --- |
| R00 | Rebaseline current source, keep/replace/merge/move/remove decisions, establish code-first execution | ARC-01/03/09 |
| R01 | Router/application ownership, direct route declarations, remove redundant routing/presentation/proof composition, preserve history and lazy boundaries | ARC-02/03/04/06, TS-05/09 |
| R02 | HTTP/API programming model: compare current Fetch, Ky, Axios, fetchBaseQuery and OpenAPI contract tooling against actual transport invariants; choose and implement only replacements with demonstrated value | LIB-01/02/04/08, TS-03/06 |
| R03 | Redux state, session/proof lifecycles and ordinary server state: classify each read and operation, expand RTK Query where safe, remove replaced state/cache/hook owners | ARC-03/06, LIB-02/08, TS-04/06/09 |
| R04 | RHF/Zod form contract migration by domain; remove duplicate form state, rule/decoder implementations and custom form engine when callers gone | LIB-03/04/08, TS-08 |
| R05 | Native UI props, shared components, CSS/tokens, selectively evaluate Radix/Lucide against real interaction needs | ARC-05/06, LIB-06, TS-07 |
| R06 | Refactor Auth/Account/Security/Team/Workspace views by business responsibility, keep feature-local behavior near owners, converge TSX | ARC-05/13/15, TS-09 |
| R07 | Evaluate i18next versus current engine, retain EN/VI and loading behavior; replace only if value and ownership are clear | LIB-05/08, TS-10 |
| R08 | Review subscriptions, render/request lifecycle, bundle and lazy boundaries; implement justified optimization; actual performance measurements deferred to local acceptance | ARC-02/03/06, LIB-09 |
| R09 | Full caller/import/export/naming and dependency cleanup, remove displaced JS and obsolete wrappers, synchronize source target and tooling, record unresolved runtime gates | ARC-01–09, LIB-07/08/09, TS-01/02/11/12 |

## Decision rules

Keep typed Redux, Zod, native component contracts, direct route imports and the ordinary-read RTK Query pilot. Review HTTP Core, session controller, application contexts/providers and custom hooks by responsibility before migration. Replace form infrastructure with RHF/Zod in applicable forms, evaluate i18n and complex UI libraries with concrete code examples. No new speculative hierarchy, duplicate state or compatibility layers. A checkpoint must identify the problem, compare the native/library option, show the target usage and deliver source replacement plus identified callers; record remaining boundaries. Do not migrate a file simply because it is JS.

Code-first user direction: do not add tests, run tests, manually trigger Actions or create CI. Keep existing tooling; defer dependency installation, strict compiler/build, browser and performance acceptance to the user's local run. Do not claim successful runtime or benchmark. Maintain secure transport, exact account/session scope, transient proofs, server authorization and no unsafe automatic retry. Keep backend/database outside FE-06.

## Current session

R00: execution rebaseline recorded.
R01-A: consolidate duplicated route outlet/provider composition in AuthLayout and WorkspaceLayout. Keep React Router nested Outlet, direct bindings, independent public/private lazy collections and existing provider/screen keys. Official React Router v7 useRoutes supports an explicit render location; React state is keyed by tree position and key. Do not flatten these boundaries just to shorten the file graph.
References: https://api.reactrouter.com/v7/functions/react-router.useRoutes.html ; https://api.reactrouter.com/v7/functions/react-router.Outlet.html ; https://react.dev/learn/preserving-and-resetting-state .

Remaining R01: reconcile navigation context with Redux ownership, review displayPage alias and route metadata's legacy presentation export, provider preload ownership and route config contract. Review actual callers before removal. No final R01 acceptance yet.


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
