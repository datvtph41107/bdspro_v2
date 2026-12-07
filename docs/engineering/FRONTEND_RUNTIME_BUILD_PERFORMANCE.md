# FE-05 — Frontend runtime, build, performance and security engineering

Status: source-first engineering phase; production acceptance pending. Baseline dev: 7f4aab8cb84c2bae85ba67d804692fb52113368a. Implementation checkpoint: f320b2419434c4f1be1a4e8d08fa1c57376a5c16.

## Problem, evidence and constraints

The reported development Network panel at /continue showed 223 requests, 2.8 MB transferred, 5.7 MB resources, 7.08 s load with Fast 4G throttling. It includes browser extensions and 304 responses; the screenshot also predates the latest chooser UI. This is a development observation, not a production benchmark, and does not demonstrate secret disclosure.

Source evidence at baseline:
- frontend/package.json: dev = vite, build = vite build, preview = vite preview.
- frontend/index.html -> src/main.jsx -> App.jsx -> static feature imports (WorkspaceLayout, TeamRoutes, AccountSettings, MFA, Profile, etc.). TeamRoutes imports six team views.
- frontend/src/components/ui/index.jsx reexports many controls; importing Button alone can pull unrelated modules in Vite dev.
- deploy/Caddyfile serves an SPA with a general fallback, but did not distinguish missing assets from navigation or define per-artifact caching.
- Existing Go server owns authentication, authorization and cookie issuance. Client module visibility is not a substitute for security.

Constraints: retain React/Vite 7, Go monolith, same-origin Caddy. No new runtime dependencies, new router, SSR, service worker, micro-frontends, CDN requirement, test or CI workflow in this source-first phase. No production deployment. Preserve existing session, proof and API contracts. Optimize from measured evidence, not framework fashion. Avoid indiscriminate chunk fragmentation, manualChunks, blanket memoization and automatic mutation retries.

## Research / engineering decisions

1. Module graph and development cost: https://v7.vite.dev/guide/performance (barrel files, extension interference, native module transformations); real community report https://github.com/vitejs/vite/issues/8237.
2. Deferred component loading: https://react.dev/reference/react/lazy and https://react.dev/reference/react/Suspense. Keep lazy declarations at module scope; React caches promises, including rejected ones. Explicit reload is preferable to silent repeated reload or proof/mutation replay.
3. Payload and main-thread cost: https://web.dev/learn/performance/code-split-javascript and https://web.dev/case-studies/truebil-lite. External case-study gains are not BDSPro gains.
4. Build artifacts: https://v7.vite.dev/guide/build ; https://v7.vite.dev/config/build-options ; https://v7.vite.dev/guide/backend-integration . Use Vite's chunk manifest for the local artifact inventory; do not ship the source mapping.
5. HTTP delivery: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching ; https://caddyserver.com/docs/caddyfile/patterns ; https://caddyserver.com/docs/caddyfile/directives/header . HTML revalidates; hashed successful asset responses can be immutable; misses are errors, not HTML.
6. Client trust: https://cheatsheetseries.owasp.org/cheatsheets/Web_Frontend_Security_Cheat_Sheet.html ; https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html ; https://v7.vite.dev/guide/env-and-mode . Client code and VITE_* values are public, authorization remains server-side. Lazy loading is a performance optimization, not an access-control mechanism.
7. User-centric measurement: https://web.dev/articles/vitals and https://web.dev/articles/defining-core-web-vitals-thresholds . Field targets p75 LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1 are reference thresholds, not BDSPro measurements.

## Implementation evidence

- ad63933: lazy-load 22 route/layout components at module scope; main selects lazy App/PublicProfile, keeps synchronous proof consumption before language initialization; SignIn and ContinueAccount remain eager within App; TeamRoutes remains a cohesive deferred group. Auth initial imports use per-control public entries instead of a broad UI barrel. AccountDataDialog loads when opened. RuntimeBoundary uses Suspense plus an error boundary, with localized loading/reload feedback; no automatic retry or secret/error rendering.
- f320b24: move RuntimeBoundary to shared UI ownership, explicit Vite dist/assets and source-map/manifest policy, disable unreviewed public-directory copying (no public directory exists at this checkpoint). Add local npm run build:report, Vite manifest static closure, file byte/gzip estimate inventory, remove temporary manifest. Caddy isolates API/asset/HTML paths, no-store API/errors, immutable success/304 for hashed assets, HTML no-cache, missing assets 404, deny source/dev paths and maps. Update deploy/README.md.
- Source check: exact candidate tree is non-truncated; all static/dynamic relative import targets in nine changed JSX files resolve; EN/VI each have 750 string keys with no missing keys. No full build, Caddy validation, browser trace or user timing claimed. Git CLI DNS resolution unavailable in execution environment; Caddy executable absent. Existing tests/CI untouched.

### Decision limits

The main/App split adds an async entry edge for Sign In; measure startup waterfall before further splitting. Account/service logic remains statically available in App; this phase removes eager feature UI, not every business string or API contract. TeamRoutes' own six static children are deferred together; split within Teams only if measured unused payload outweighs extra loading/interaction latency. Two small locale resources remain static after the previous MIME failure; do not reintroduce incompatible JSON module imports. No new asset copying or public path until reviewed. Build report is an artifact estimate, not a browser trace; gzip estimate differs from actual HTTP transfer. No code secrecy or security certification implied.

## Long-term requirement matrix (48 items)

Status: **S** = source implemented, acceptance outstanding; **P** = partly implemented or requires further source review; **O** = open. **P0** release/critical foundation; **P1** cost/maintainability; **P2** measured optimization. No item is marked accepted.

| ID | Priority | Requirement and concrete closure evidence | Status |
|---|---|---|---|
| FE-05.01.01 | P0 | Distinguish dev, preview, deployed production; document exact run commands and prohibit public dev server | S |
| FE-05.01.02 | P0 | Only completed dist/index.html and assets delivered; inspect actual release file tree | S |
| FE-05.01.03 | P0 | Reproducible Node/npm/Vite lockfile, npm ci, supported Node version; compare resolved dependency tree | O |
| FE-05.01.04 | P0 | Public configuration and private secret inventory; no credentials in VITE_* or emitted artifacts | P |
| FE-05.01.05 | P0 | No public source map or build manifest; controlled private debugging metadata if later needed | S |
| FE-05.01.06 | P1 | Record build identity, artifact byte sizes and static closure per entry; retain comparable local reports | S |
| FE-05.02.01 | P0 | Trace index.html -> main -> App and route import graph; identify initial feature module paths | S |
| FE-05.02.02 | P0 | Defer Workspace and account/security/team UI behind route rendering; no initial Team UI in cold unauthenticated trace | S |
| FE-05.02.03 | P1 | Public profile loads independently of App; measure bootstrap overhead and public route payload | S |
| FE-05.02.04 | P1 | Review broad barrel imports on hot paths; retain meaningful narrow owner entrypoints | P |
| FE-05.02.05 | P0 | Accessible loading/error boundary for delayed modules, explicit reload and no raw error disclosure | S |
| FE-05.02.06 | P1 | Nested dialogs/heavy features load on use; report AccountData, QR and future map bundle cost | P |
| FE-05.02.07 | P2 | Team route sub-splitting and concurrent route preparation; compare request waterfalls | S |
| FE-05.02.08 | P2 | Intent prefetch only with measured navigation benefit and bandwidth constraints; no blanket prefetch | O |
| FE-05.03.01 | P0 | HTML revalidation and content-hashed asset immutable caching; verify actual GET/304 headers | S |
| FE-05.03.02 | P0 | Missing JS/CSS returns 404, API cannot fall into HTML; verify deep links and non-document requests | S |
| FE-05.03.03 | P0 | Production root excludes source, node_modules, maps, tooling, manifests and secrets | S |
| FE-05.03.04 | P1 | Compression policy: retain gzip; measure transfer vs CPU before zstd/Brotli/precompression | P |
| FE-05.03.05 | P1 | Asset lifecycle: SVG/font/image import, dimensions and sizes; no arbitrary public directory copy | P |
| FE-05.03.06 | P0 | Atomic release and retain prior hashed assets for active clients; deploy/rollback procedure | P |
| FE-05.04.01 | P0 | Browser trust boundary: protected API validates session, action and resource on every request | P |
| FE-05.04.02 | P0 | Inventory local/session storage, cookies, proof lifetimes and cross-tab scope; no bearer secret in storage | P |
| FE-05.04.03 | P0 | XSS audit: unsafe HTML/DOM sinks, URLs, SVG and external content; escape untrusted input | O |
| FE-05.04.04 | P0 | CSRF/origin/credential/CORS policy review for each mutation and OAuth flow | P |
| FE-05.04.05 | P0 | HTTPS, Secure/HttpOnly/SameSite policy and CSP/header behavior verified at edge; no weakening to fix UI | P |
| FE-05.04.06 | P0 | Sensitive API/cache/error policy, no secret/request payloads in logs and no raw exceptions | P |
| FE-05.04.07 | P1 | Dependency vulnerability/license inventory, upgrade policy and reproducible dependency lock | O |
| FE-05.04.08 | P0 | Release checklist: authorization bypass, data exposure, direct URL and public artifact inspection | O |
| FE-05.05.01 | P0 | API request ownership by feature, one canonical transport, explicit session capture | P |
| FE-05.05.02 | P0 | Cancellation and stale-response prevention per route/session/revision; review all reads | P |
| FE-05.05.03 | P1 | In-flight read deduplication only where same operation/scope; no cached authorization | P |
| FE-05.05.04 | P0 | Mutation exclusive lock, uncertain outcomes reconciled by read; no automatic replay | P |
| FE-05.05.05 | P1 | Inventory initial/route API calls, remove hidden duplicate reads and sequential avoidable round trips | O |
| FE-05.05.06 | P1 | Timeout, 429 backoff, offline/error recovery and request-ID correlation without credential logging | P |
| FE-05.06.01 | P1 | Measure React renders, effects and subscriptions; profile before applying memo/useMemo/useCallback | O |
| FE-05.06.02 | P1 | Stable route, session and resource identity; avoid duplicated derived state and stale effects | P |
| FE-05.06.03 | P1 | Form loading/feedback, preserve input and focus across safe transitions; evaluate layout shifts | P |
| FE-05.06.04 | P2 | Long-list/pagination/virtualization and map/media cost only on actual workload evidence | O |
| FE-05.06.05 | P1 | Responsive, keyboard and reduced-motion accessibility under real loading/error states | P |
| FE-05.06.06 | P1 | Locale and theme initialization cost; optimize locale chunking only after measure and MIME compatibility | P |
| FE-05.07.01 | P0 | Controlled cold/warm dev and production traces, same route, account state, browser, device and throttle | O |
| FE-05.07.02 | P1 | Record initial JS/CSS raw/gzip bytes, actual transfer, request/parse/evaluate/long tasks and API timing | P |
| FE-05.07.03 | P1 | Establish route budgets from baseline, including p75 field Core Web Vitals when traffic exists | O |
| FE-05.07.04 | P1 | Client error/operation observation with privacy-safe data and version/request IDs; no external SDK by default | O |
| FE-05.07.05 | P0 | Release smoke, old-tab chunk loading, rollback, HTTPS/security header and cache verification on staging | O |
| FE-05.08.01 | P0 | Record surface -> root -> mechanism -> impact -> solution -> operation for every material change | S |
| FE-05.08.02 | P1 | Developer code review: ownership, unused symbols, dependencies, costs and rollback evidence | P |
| FE-05.08.03 | P1 | Define when adding libraries, caches, CDN, SSR, or new rendering model is justified by evidence | S |

## Follow-up — committed navigation, runtime churn and isolated artifact reports

Source checkpoint: 5f26e46808eda12dd878685c46dbc3ac86452003. No new runtime dependencies, tests or CI changes. The baseline numbers in this document remain development observations, not production measurements.

- 940f318: `routes/pages.js` declares view and step-up metadata, `routes/components.js` owns 28 lazy loaders with shared per-feature promises, 30 route entries carry view metadata. `usePage` begins preparation only for a changed, normalized route; shell, wrapper, destination and known auxiliary code are initiated together. No speculative hover or API prefetch. TeamRoutes no longer statically imports six child views. Main begins module loading while language initializes, after synchronous proof consumption. Shell and expiry dialog have separate failure/loading boundaries. Code loading is not authorization.
- 002b120: avoid identical registry/candidate presentation state updates; deterministic session registry order; remove monitor's initial read because useSession owns initial restore/chooser reads; coalesce same-burst invalidation signals, preserving a follow-up fresh check for events arriving during an in-flight check. Pause UI countdown ticks when document hidden; recompute from wall clock on return. Session polling, activity policy and server expiry unchanged. Route effect handles same-page selection changes.
- 5f26e46: `routeFeatureNames` shared by loader and build inventory. `npm run build:report` uses Vite API in disposable temp directory; no overwrite of existing dist or public manifest; summarizes each route's static closure, raw JS/CSS and estimated gzip sizes. Explicit route selection prints file-level inventory. No runtime timing implied. The report is not a deployment artifact.
- Actual source checks: 13 changed JS/JSX/MJS files have resolved static/dynamic relative imports in nontruncated exact tree; 30 declared route views match the 28 registered loaders (views can be shared). Node 22.16.0/npm 10.9.2 available locally, GitHub DNS checkout unavailable and Caddy unavailable. No production build or browser timing run; report's manifest mapping still needs a real build. No tests/CI added or run.

Research: React lazy caches load promises (https://react.dev/reference/react/lazy); Vite 7 build options compute preload dependencies and load async CSS with chunks (https://v7.vite.dev/config/build-options). Resource timing distinguishes transferred, encoded and decoded sizes (https://developer.mozilla.org/en-US/docs/Web/API/Performance_API/Resource_timing). Use those measurements rather than a request-count target. The source changes are structural hypotheses until measured.

Requirement status refinements: FE-05.02.07 has source-level implementation (targeted Team view split, concurrent route preparation), but acceptance requires actual waterfall/byte comparison. FE-05.05.03/05.05 and FE-05.06.02 have further source improvements, remain partial for whole-app audit. FE-05.01.06/05.07.02 have route-level inventory capability, production build/measurement outstanding. FE-05.01.03 still open: no frontend lockfile at this checkpoint; do not fabricate npm resolution or claim npm ci reproducibility. FE-05.02.08 remains deferred; speculative intent prefetch requires measured benefit. Security/production deployment and property/map workload requirements remain open or partial as recorded.

## Operational sequence and acceptance (not executed)

1. Pull dev, stop Vite dev, run npm run build:report in frontend. Compare identical command on baseline and candidate in separate worktrees; reports use actual built bytes. Do not deploy the output before validating the build and edge.
2. Run npm run preview with Go locally. In a clean browser profile without extensions record cold/warm /sign-in (no session), /continue (valid candidate), authenticated /account, /workspaces and direct public profile. Compare JS/CSS bytes, transferred bytes, request initiators, Fetch/XHR vs script/style, and navigation timings; inspect no unrelated Team UI on sign-in. Browser code remains inspectable.
3. Validate Caddy configuration with staging values; verify HTML no-cache, JS/CSS immutable, missing assets and source paths 404, API no-store, Content-Type and security headers. No production exposure until authorization and proof flows validated.
4. Only after baseline comparison set realistic route budgets; do not claim target gains or use arbitrary global request-count caps. Record data in this requirement file or a separate dated evidence record, including SHA and conditions. Defer tests and full acceptance according to the owner source-first workflow, not as a claim that acceptance is unnecessary.
5. Prioritize P0 source gaps, then P1 measured hot paths, then P2 when actual BDSPro property/search/map workloads justify them.

## Governance

NÊN: small explicit feature boundaries; standard React/Vite APIs; versioned static artifacts; same-origin Go/Caddy; evidence-led changes.
KHÔNG NÊN: disable DevTools, obfuscate for security, publish source checkout, cache private API, retry writes automatically, change framework solely due to development request count.
CHƯA NÊN: SSR, micro-frontends, new state frameworks, manual vendor chunks, service worker, blanket prefetch, third-party analytics until requirement and measured benefit justify their lifecycle cost.

## PL checkpoint — loading experience and bounded code warming

See [FRONTEND_LOADING_PRELOAD.md](FRONTEND_LOADING_PRELOAD.md) for PL-01–PL-20, behavioral matrix and measurement gates. The latest source adds optional static module warming during an explicit session restoration or account choice, gated by durable route, online/visibility and available bandwidth hints; data reads and protected mounts still wait for confirmation. Structured skeleton variants are opt-in for Notifications, Active Sessions and Team List. No new dependency, API prefetch, hover sweeps, timer delays or measured performance claim. Existing source-first acceptance remains pending.
