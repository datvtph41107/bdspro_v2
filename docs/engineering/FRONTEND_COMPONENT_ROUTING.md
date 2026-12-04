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
