# FE-ROUTER-001 — Declarative routes and feature ownership

Reference: lumi-ct client at e3aa365c82295c44363697e39b97aceb43b08c49. Adopt its direct route declaration, not its commented-out ProtectedRoute or eager page imports.

## Source implemented
- [x] App is BrowserRouter composition root.
- [x] Canonical route declaration includes direct lazy component, path, layout and enforced access.
- [x] Nested layout routes with Outlet; selected-session and guest guards; onboarding requires verified session despite auth layout.
- [x] React Router replaces manual URL matching, navigation and history listener. Existing durable URL aliases remain. Transient proof screens match an in-memory path only; cannot be resurrected through a browser URL.
- [x] Per-route screen modules replace two large render dispatchers. No duplicated named component registry.
- [x] Workspace team state is owned by WorkspaceShell and keyed by selected session.
- [x] Account-read effects for sessions, sign-in methods and MFA status live in their respective screen modules.
- [x] Build report uses route entry paths from the registry; public entry remains isolated.
- [x] Cross-route identity hooks are grouped by route-declared lazy flow; React render profiling remains pending.
- [ ] Reproducible npm lockfile; registry DNS blocked in editor environment.
- [ ] Local build and manual IAM acceptance, including deep links, POP, callback scrubbing, Continue, account switch, 401/500, MFA/proof expiry and locale/chunk loading. No CI/test added.

## Developer workflow
New durable route: add a route screen module and one entry in routes/auth.routes.js or routes/workspace.routes.js. No change to App or layout dispatch.
Run npm install in frontend then npm run build and npm run build:report -- login account profile. Review and commit generated package-lock.json locally. Do not assume runtime verification.

- [x] Step-up status, factor/code and retry are route-owned; protected mutations receive the route proof explicitly. No global step-up hook or factor setters.

- [x] Separate public/auth/workspace route declarations; pages.js derives route metadata. ApplicationProvider delegates session commands and cross-route identity flow composition to dedicated owners.

- [x] Team route modules declare their own page and bind to a single shared team-data boundary; no second component registry or repeated account binding. Account-read operation is declared by its route instead of a hidden page-keyed reader map. Public URL matching uses the same router library; it does not initialize the authenticated runtime. The matcher itself is an additional public-entry dependency; measure it during build review.

- [x] Profile save, password change and account deletion are route-owned operations. The only shared account proof state is the multi-screen email-change flow; Google callback remains with its existing cross-route owner. Route actions check mounted route and selected record, but reconcile a committed security mutation even if its screen is obsolete. Public entry is generic and uses the matched route's component and parameters.

- [x] Route-declared lazy flow owners for login/registration, recovery, email change and Google connection. FlowBoundary mounts only the selected flow, preserving multi-step proof state across its pages. Startup proof reference is consumed on first committed flow mount; navigation invalidates active proof scope. No global useIdentityFlows hook remains. Session controller and shared email seed/feedback remain application-owned. Runtime acceptance pending.

- [x] Countdown deadline stays shared; ticking is owned by the active login flow or countdown screen. No once-per-second application provider update. Route action errors now check navigation epoch as well as selected record; security 401 reconciliation is preserved. Flow hooks invalidate asynchronous continuations on unmount. Build report includes the declared lazy flow entry.

- [x] Flow lifetime is outside PageFrame's compact/normal markup, preventing loss of login/MFA or registration state on a layout transition. Async navigation reads the latest route preparation and router callbacks. Resource consumers can subscribe to their stable namespace branch via useResources.

## Remaining source and acceptance limits
- Direct UI imports replace the aggregate UI barrel; scoped locale reads use the existing useResources contract. Shared CSS foundation and one canonical resource file per locale are retained intentionally rather than split without measured benefit.
- Lockfile remains unavailable: npm registry lookup on the editing host failed EAI_AGAIN. Generate with npm install --package-lock-only --ignore-scripts in frontend, review the resolved graph, then npm ci.
- Existing automated checks have not been updated or run (including legacy route-copy and old helper contracts). Full JSX/Vite build, SQLC regeneration, Go build, and browser acceptance remain unverified. No production integrity or deployment acceptance claimed.
