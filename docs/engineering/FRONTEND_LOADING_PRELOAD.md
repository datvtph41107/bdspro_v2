# PL — Preloading, loading experience and runtime performance

Baseline 794ce0a; scope frontend, existing auth/session/workspace boundaries. Source checkpoint, not runtime acceptance. Related NAV-07..15, OT-06..18, WS-06..15. Maintain direct route binding conventions and existing shared lazy import promises. No new dependency, API, schema, service worker or general scheduler.

## Research and applicability

- LogRocket, updated 2025-04-16: https://blog.logrocket.com/ux-design/skeleton-loading-screen-design/ . Distinguishes static, animated and frame-display skeletons. Match layout, progressively reveal content, prefer structural cards/tables/lists, avoid placeholders for small controls, support accessibility. Perceived progress is not measured latency. Fixed placeholder counts are design estimates, never actual row counts or private data.
- React Suspense https://react.dev/reference/react/Suspense and lazy https://react.dev/reference/react/lazy : retain revealed content where correct; identity-key resets remain necessary. Suspense for code loading does not automatically make ordinary fetch data suspend. Do not wrap identity/workspace changes in a transition that keeps prior private content visible.
- web.dev https://web.dev/learn/performance/resource-hints and https://web.dev/learn/performance/prefetching-prerendering-precaching : speculative fetch competes with critical resources; respect Save-Data and slow network. Vite owns module dependencies/CSS, not manual link tags.
- https://web.dev/articles/vitals : field p75 targets LCP <= 2.5s, INP <= 200ms, CLS <= 0.1; these are page-level general benchmarks, not SPA route latency guarantees.

## Owners and execution

- Browser/React Router: URL/history. Redux: admitted route/session, no new loading slice. useSessionRuntime/useSessionController own session confirmation. routeModules.ts + lazyFeature.ts own code loading. routePreload.ts is a pure decision helper for optional warming (durable protected route, visible, online, no Save-Data, no known 3g or slower). If connection API absent, permit bounded warming after explicit intent. Required route loading is never blocked by these hints.
- Existing startup proof consumption and restoration route remain first. During selected restore or explicit chooser selection, initiate inspectProfile then optionally start static route imports via prepareRouteWhileVerifying. Do not await code before starting authentication. React mount and API reads remain gated; no workspace grant, proof consumption, mutation or credential access at module top level. Shared import Promise deduplicates prepare and render. Imports cannot be reliably canceled after start; bounded scope prevents unbounded waste. A module failure stays in existing RuntimeBoundary; no auto reload/replay. Static bundle code is public, not a security boundary. No secret in JS.
- Existing useQueryRead owns RTK Query display-read adaptation. useScopedRead owns fresh visit reads. Same-scope refresh retains confirmed display only for opted-in pages and disables actions; initial load no old data, error retry, scope change clear. Backend remains authorization authority. Never use old-account/old-workspace data to fill new skeleton.
- LoadingIndicator owns generic progress/screen/inline and structural skeleton shapes default/table/list/cards, CSS tokens, fixed visual placeholder counts, aria-hidden decorative placeholders, one status label and reduced-motion. Views choose shape by content. Notifications uses table, Active Sessions list, TeamList cards. Auth verification remains neutral status; no fake account, permission, progress percent or grant. No artificial minimum loading duration.
- No data prefetch in this checkpoint. Future data prefetch only after measured benefit, explicit scope, endpoint allowlist, freshness and request budget; use RTK Query existing query/cache contract. Fresh security reads, team grants, OTP/MFA, invitations mutations and account exports are excluded. No automatic prefetch across candidate accounts.

## Requirements and To-do

| ID | Owner / task | Concrete acceptance |
|---|---|---|
| PL-01 | Route modules: inventory current import graph and cold/warm route baseline | build report and Network waterfall, same SHA/device/network, distinguish Vite dev and production |
| PL-02 | Bootstrap: overlap language and module startup, preserve proof handling | no callback query leaked; no unrelated route mounts |
| PL-03 | Session controller/runtime: warm static modules during active verification | profile request starts first; code and profile can overlap; no protected API before confirmation |
| PL-04 | routePreload: network/visibility gate | saveData, offline, hidden, 2g/3g skip optional warming; mandatory navigation still loads; unknown API fallback bounded |
| PL-05 | lazyFeature: one Promise for preload/render | repeated prepare does not start another import; rejected module handled by existing boundary |
| PL-06 | Layout: persistent shell and scoped Suspense | navigation within same scope retains header; no identity leakage; no new keys beyond existing visit reset |
| PL-07 | UI: canonical skeleton shapes | table/list/cards approximate final content and responsive breakpoints; no fake controls; no real names/counts |
| PL-08 | Views: progressive reveal | independent sections may show when ready; dependency/security checks remain ordered; not every field needs skeleton |
| PL-09 | Query: initial vs refreshing vs ready | same-scope refresh retains approved display and disables dependent commands; no full-screen spinner for local reads |
| PL-10 | Query: cache key, stale response, abort | session + restore + workspace + resource parameters where required; A->B->A rejects stale visits; no mutation replay |
| PL-11 | Optional intent prefetch research | compare real route miss rate and bytes wasted; no hover/touch sweep until justified; evaluate bounded endpoint prefetch using canonical args |
| PL-12 | Workspace context | no data/grant prefetch for unselected workspace; switch must confirm target relationship; deny/expired not loading forever |
| PL-13 | Error and retry | transport failure != invalid session; retry exact read; module failure explicit reload, no automatic proof replay; use existing request IDs |
| PL-14 | Accessibility | one useful status per region, decorative skeleton hidden, reduced-motion honored, real focus restored only as appropriate |
| PL-15 | Visual stability | use same dimensions/spacing and breakpoint; record CLS and per-transition layout shifts; no forced delay |
| PL-16 | CPU/memory | limit placeholder nodes/animations; no permanent timers/listeners; browser performance/heap profile on low-end device |
| PL-17 | Network budget | count critical vs optional requests, bytes/cache hits, unused warm chunks; no unmeasured manual vendor splits or service worker |
| PL-18 | Operation semantics | button loading for writes; determinate progress only from real measurable work; no fake percent, no duplicate submit |
| PL-19 | Security | no protected data before confirmed selection; no old-scope DOM, no browser persistence of sensitive data, no API caching at edge; server checks every action |
| PL-20 | Regression and performance acceptance | cold/warm restore, chooser, navigation, refresh, offline/error, logout/expiry, account/team switches, reduced-motion; measure p50/p95 route-to-content and route-to-ready, p75 field CWV when collected; source-first until verified |

## Checkpoint status

PL-03/04/05: implemented bounded static warming using existing loader; PL-07/14: implemented structural placeholder and reduced motion; PL-09: preserved prior behavior; PL-02/06/10/13/18/19: existing mechanisms preserved, acceptance open. PL-01/08/11/12/15/16/17/20: further measurement/domain audit required. No claims of performance improvement without data.

## Operational measurement

Use two worktrees at baseline/candidate, same lockfile/environment/build configuration and production preview. Record SHA, CPU/network throttle, browser cache condition and account/workspace fixture. npm run build:report; npm run build; npm run ui:trace (see script usage); DevTools Network/Performance + React Profiler. Test cold reload selected route and explicit chooser under delayed /me/profile. Measure profile start/finish, module starts/finishes, first shell paint, skeleton duration, first meaningful content, first actionable ready, data GET count, transferred and unused bytes. Compare 20+ repetitions per scenario for an initial exploratory p50/p95, more samples for reliable tails; distinguish lab from field. Do not log credentials, email, raw URLs or data in timing instrumentation. Reject changes that increase critical path, layout instability or unnecessary server load without an explicit benefit.

Browser gate adds delayed Notifications initial read: structural table placeholder, hidden decoration, no interactive controls, reduced-motion and replacement after response. Existing refresh test checks retained table, disabled controls and one request. Unit covers preload gate; browser restore/scope and real timings still pending. No build/typecheck/lint/test run. No change to backend or workspace domain; WS-02 onward and OT-16 onward remain open.
