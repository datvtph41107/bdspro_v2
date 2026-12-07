## Test organization

- `tests/unit/`: functions, browser storage and runtime modules.
- `tests/contract/`: API transport and response contracts.
- `tests/architecture/`: source ownership, route and resource checks.
- `tests/browser/`: explicit Playwright browser gate; not part of `npm test`.

Run `npm test` from `frontend/`; the repository gate `bash scripts/auth-gate.sh --frontend-unit` uses the same command. Go tests remain alongside their package, and SQL checks remain under `db/checks/`. No test execution is implied by the relocation.

> **FE-06 migration:** [Current architecture](../docs/engineering/FE-06-SOURCE-TARGET.md) and [implementation tracker](../docs/tasks/FE-06-ARCHITECTURE-AND-LIBRARIES.md). TypeScript tooling declared, migration in progress. Registry access is required for the first real npm lockfile. Run `npm install --package-lock-only --ignore-scripts`, review/commit the lockfile, then `npm ci`, `npm run typecheck`, `npm run lint`, `npm run build`. No runtime acceptance yet.

> **Current source checkpoint — FE-04 (2026-12-03):** [Product experience and canonical architecture](../docs/engineering/FRONTEND_PRODUCT_EXPERIENCE.md). Development code is integrated in `dev`; test/CI execution and production acceptance are deferred. Historical gates and migration notes below must not be interpreted as verification of current HEAD.

# Current frontend development gate (FE-02 / FE-UI-013)

The production build has one explicitly configured entry, `frontend/index.html`.
The Vite client has no custom environment-variable exposure (`envPrefix: []`);
its built-in `DEV` flag still controls local Mailpit/readiness links. Do not
put secrets in browser code. `npm run preview` also uses the built application,
so open Mailpit directly at http://localhost:8025 when reviewing local artifacts.
Vite development serves source modules by design; do not publish the development
server or the repository as the production web root. Deploy only the verified
`frontend/dist` directory with same-origin API ingress. Client-side bundles are
public code, not a place to store credentials or authorization rules.

Dependency reproducibility is pending the first reviewed npm lockfile. From
`frontend/`, on a machine with npm registry access:

```bash
npm install --package-lock-only --ignore-scripts
git diff --no-index /dev/null package-lock.json  # review first generated lockfile
npm ci
npm run build
```

Review and commit the generated lockfile separately; use `npm ci` thereafter.
Do not hand-author the transitive dependency graph. The commands above are the
pending acceptance procedure, not evidence that the current HEAD has built.


```bash
npm ci               # once the reviewed lockfile exists
npm run build        # production artifact and layout verification
npm run dev          # local browser integration
```

See [FE-02 runtime foundation](../docs/engineering/FRONTEND_RUNTIME_FOUNDATION.md) for current requirements, code ownership, isolated verification and pending acceptance. The historical baseline below describes previous checkpoints; it is not proof of the current branch's build or database migration state.

# BDSPro local authentication frontend

Development React/Vite client. Node 22.12+. Backend at 127.0.0.1:8080, Mailpit localhost:8025.

    npm install
    npm run dev
    npm test
    npm run build

Open http://localhost:3000; set FRONTEND_URL=http://localhost:3000 on the backend. Vite proxies /api, /health and /ready to Go; no CORS grants. npm run preview is local, not production ingress. Apply migrations through version 18 (CI verified), with matching SQLC v1.31.1 bindings. Migration 19 candidate removes the unused OTP password recovery table; verify CI before use. Stop the old backend before applying migration 19, because old binaries still call its delete query. Downgrade restores only an empty legacy table; obsolete OTP proofs are not restored.

## Authentication
Email signup uses 6-digit code or Verify Email link, 10-minute expiry, 60-second resend, browser-bound proof and completion receipt. After verification, sign in explicitly. Username is now a distinct canonical identity (3–32 ASCII letters, digits, underscores; lowercase; unique at verification). Sign in with username or email; existing and Google-first accounts can choose an initially unset username in onboarding/profile. Existing usernames are immutable in the supported API. Pending registration does not reserve usernames; a conflicting verification requires starting over with a different username. Migration 16 passed CI; downgrade loses username assignments while keeping user IDs/email. Google signup/login both use intent login, with state/PKCE/browser proof stored for callback. Configure a Web application OAuth client and exact redirect URI http://localhost:3000/auth/google/callback; backend environment only for client secret. Google first signup has no BDSPro OTP. Migration 17 allows a newly verified Gmail/password registration to associate Google on first sign-in if exact verified Gmail matches and no mapping exists. Existing users, non-Gmail, changed email and explicitly disconnected users require password login and explicit linking. Association ends prior sessions and proofs, then issues a new session on the same user ID. No silent relink or provider replacement. Google-first can set password using recovery. Forgot password uses only 30-minute reset link (generic response, no delivery guarantee); successful reset revokes all old sessions. Email change uses fresh password proof and a 10-minute maximum verification link to the new mailbox, bound to the issuing session. Open in the same browser, confirm explicitly, then sign in again. Pending legacy OTP requests are discarded on upgrade/downgrade. Google-only email changes use the current-mailbox step-up described below (not forced Google credential reauthentication). No fake CAPTCHA.

## SEC-02 browser transport
Browser login and Google login callback request cookie transport. Go sets per-session HttpOnly cookie; HTTPS uses Secure, SameSite Strict, __Host- prefix and no Domain; loopback local HTTP uses distinct development cookie. Session ID (not credential) selects the cookie through X-BDSPro-Session. Unsafe requests require exact FRONTEND_URL Origin. React does not receive or persist access tokens, uses same-origin fetch, and rejects redirects. Registry v3 stores only allowlisted account/session metadata in localStorage (short and remembered), selection is tab-specific in sessionStorage. Short cookie has no persistent expiry, but browser session restore may retain session cookies; backend 30-minute idle/12-hour absolute is authoritative. Remembered 24-hour idle/7-day absolute remains unchanged. All candidates are verified against backend; storage does not grant access. Profile checks matching user ID, status checks session ID/creation time/mode. Browser storage contains separate registration/OAuth proofs, not session bearer tokens; these flows still need review.

Upgrade clears v1 and v2 bearer entries in the current browser storage and requires fresh sign-in. Other open old frontend tabs must reload; old backend bearer sessions remain valid until revoked/expired, so review Active sessions and revoke old sessions. API bearer compatibility remains deliberately; no production deployment approval. Cookie registry soft cap 8; expired/invalid cookies reclaimed on admission, active unused sessions require explicit logout/revoke. Concurrent admissions can exceed soft cap. If storage is cleared or response lost, active cookies can remain without UI metadata until expiry; use session management or browser site-data clearing (latter does not revoke server sessions). Chromium session lifecycle passed at 9753d5a; real Google, SMTP and production ingress are still pending.

## Session UX checks
Add/switch accounts preserves independent cookies; selected session ID is tab-specific. Focus/visibility and invalidation hints revalidate; polling status does not extend idle; trusted pointer/key activity is throttled. 401 invalid_session only invalidates matching metadata; ordinary network failure is not logout. Logout/revoke and credential mutations clear selected cookie; other revoked cookies cleared on status check. Active sessions lists actual server data, device names inferred from User-Agent. Verify two accounts in two tabs, reload/continue, revoke single/others/all, reset password and other-account isolation, browser close/reopen, Google callback/link, cancellation, SMTP and Mailpit flows. Production requires HTTPS same-origin ingress and external/browser acceptance. Team/workspace scope is not implemented.

See docs/tasks/RQ-IAM-SECURITY-POLICY.md for evidence and pending gates.

## Browser acceptance (SEC-02.3)
From repository root, with Docker, Go, SQLC, migrate and Node available, run `bash scripts/auth-gate.sh --browser`. It archives committed HEAD, builds React, runs the normal integration gate, installs pinned Playwright into the disposable archive only, and runs Chromium against the real router and built app on ephemeral HTTPS loopback. On Linux, browser OS dependencies must be available; CI sets BDS_BROWSER_INSTALL_DEPS=1 to install them explicitly. No working .env, provider credentials or persistent database are used. SMTP intentionally disabled; accounts are synthetic preverified fixtures, so this does not test signup mail delivery. Browser certificate exception is test-only. Cross-origin attempt uses a separate local TLS origin; no external browser network permitted. No browser traces/cookie dumps uploaded. See security policy for current acceptance status.

Google-only email changes use current-mailbox step-up and new-mailbox verification, both bound to the original session. This is not fresh Google credential authentication or MFA. Password accounts must continue using their current password. Browser gate uses a synthetic provider profile via a test-only fixture endpoint, actual Go session issuance and a loopback SMTP sink; external Google and SMTP acceptance remain pending.

## Current runtime environment contract (IAM-B01)

See [baseline delivery](../docs/tasks/RQ-IAM-BASELINE-RELEASE.md). Current tested schema is 23 (not the historical migration 18/19 checkpoint above). APP_ENV=local, FRONTEND_URL=http://localhost:3000 and Mailpit for local; Google optional but callback must exactly match FRONTEND_URL + /auth/google/callback. Deployed dev and production use a distinct HTTPS origin, same-origin built React assets/API reverse proxy, loopback Go listener, configured Google and implicit TLS SMTP. Mailpit convenience links appear only in Vite development on HTTP loopback UI. No real provider or deployment acceptance yet. Optional MFA expansion deferred, private activation remains closed.

## Frontend engineering standard

See [FE-01](../docs/engineering/FRONTEND_STANDARD.md) for directory ownership, styling, API/session boundaries, naming conventions, and validation limitations.

## UI foundation development showcase

Start the Vite development server with `npm run dev`, then open http://localhost:3000/dev/components/index.html. The showcase uses the real UI primitives and shared theme, without application bootstrap, session or API services. It is intentionally outside src and not imported by the production entry. The standard `npm run build` still produces only the application entry and hashed assets. See [FE-UI-FOUNDATION-001](../docs/tasks/FE-UI-FOUNDATION-001.md). The confirmation example uses the actual shared ConfirmDialog; manually check Cancel initial focus, Tab/Shift+Tab, Escape and focus return in light and dark themes. It does not send API requests.

The local authenticator QR encoder is vendored with its MIT notice in `src/vendor/qrcode.LICENSE`. The production build is configured to include that notice in the generated QR-containing JavaScript chunk. Verify after building with `grep -l 'Copyright (c) 2009 Kazuhiko Arase' dist/assets/*.js`; inspect the complete notice, not just the marker. No external QR generation service is used.


### Current routing and performance contract

See [Frontend component routing](../docs/engineering/FRONTEND_COMPONENT_ROUTING.md). Route bindings use direct component symbols inside independently loaded auth/workspace groups. Build report supports `--viewport=desktop` (default) and `--viewport=mobile` for registration's optional showcase. `--startup=target` (default) models the target route closure; `--startup=restore` also includes the public loading group for session-bound routes on successful restoration. Both are artifact estimates, not browser timings.

```bash
npm run build:report -- login account --locale=vi --viewport=mobile --startup=restore
npm run build:report -- account --from=login
npm run ui:trace -- "visible text or catalog.key"
```
