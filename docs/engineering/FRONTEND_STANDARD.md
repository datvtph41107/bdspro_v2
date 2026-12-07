> Current FE-06 target (implementation OPEN): [Frontend architecture and technology decisions](FE-06-FRONTEND-ARCHITECTURE.md) and [FE-06 execution tracker](../tasks/FE-06-ARCHITECTURE-AND-LIBRARIES.md). These supersede conflicting historical JS-only, naming, alias and dependency recommendations below for future implementation; runtime source remains unchanged until migration commits land.

> Current source checkpoint: [FE-04 product experience and canonical architecture](FRONTEND_PRODUCT_EXPERIENCE.md). Source-first dev integration is not production acceptance. Current UI public entries are component-local `index.js`; older root-barrel and pre-module descriptions below are historical.

> Current runtime work: [FE-02 runtime foundation](FRONTEND_RUNTIME_FOUNDATION.md). Current style/resource conventions: [style and resource ownership](FRONTEND_STYLE_RESOURCE_OWNERSHIP.md). Historical descriptions below are not current acceptance evidence.

# BDSPro V2 frontend engineering standard — FE-01

Status: implemented structural baseline on dev; runtime/build gate not yet verified. Do not treat this document as a completed production security audit.

## Evidence and decision

Baseline: e3e5424e1957f028f70e1b7dd390cd34d8518cdf. App logic and JSX were concentrated in main.jsx (~1,218 lines); the same API object exposed 44 methods across unrelated domains. Root global styles and UI styles overlapped. The previous UI refactor already preserved real backend calls.

References inspected:
- [TikTok UI: App](https://github.com/datvtph41107/tiktok-ui/blob/9ab8f0932cba7b8210d475953384f01a1275e9fe/src/App.js), [Button](https://github.com/datvtph41107/tiktok-ui/blob/9ab8f0932cba7b8210d475953384f01a1275e9fe/src/components/Button/Button.js), [HTTP request](https://github.com/datvtph41107/tiktok-ui/blob/9ab8f0932cba7b8210d475953384f01a1275e9fe/src/utils/httpRequest.js): colocated modules, route/layout separation and service boundary. Do not copy conflicting boolean variants, swallowed errors or global outline removal.
- [Lumi CT: App](https://github.com/datvtph41107/lumi-ct/blob/e3aa365c82295c44363697e39b97aceb43b08c49/client/src/App.tsx), [route config](https://github.com/datvtph41107/lumi-ct/blob/e3aa365c82295c44363697e39b97aceb43b08c49/client/src/config/routes.config.tsx), [BaseApiClient](https://github.com/datvtph41107/lumi-ct/blob/e3aa365c82295c44363697e39b97aceb43b08c49/client/src/core/http/clients/BaseApiClient.ts): typed contracts, route policy and central HTTP settings. Do not introduce client hierarchies, multiple state stores, or unrelated dependencies just to mimic the directory tree.
- [Vite CSS features](https://vite.dev/guide/features), [Vite environment exposure](https://vite.dev/guide/env-and-mode.html), [React Router modes](https://reactrouter.com/start/modes), [Tailwind theme](https://tailwindcss.com/docs/theme), [Radix primitives](https://www.radix-ui.com/primitives).

Stack now: React 19, Vite 7, existing JavaScript/JSX, native Fetch, CSS Modules, CSS custom properties, node:test. No new package added. Prefer TypeScript for a separately verified migration, React Router for stable URL routes, and Radix for demonstrated complex accessible controls. No parallel Tailwind/SCSS system, no Axios/Redux/Zustand without a specific need. This choice reduces setup cost, not a measured performance claim.

## Ownership and dependency direction

    main.jsx -> App.jsx -> routes/pages.js (metadata) + layouts + views
    views -> shared components/ui + domain services
    services -> core/http/request.js
    core/session and core/security -> browser transport/proof state only
    styles/tokens.css -> CSS Modules and global patterns

main.jsx is the composition entry. App owns the existing identity flow, selected-session validation, navigation and coordination. routes/pages.js owns page title/layout/activity metadata; it is not a full browser router and is not server authorization. AuthLayout and WorkspaceLayout own chrome. views/auth owns guest forms and their private components; views/account, views/security, views/workspaces own their domain screens. A local component stays inside its domain until a second independent caller needs it. components/ui never imports services, views, auth/session state, or feature-specific validation. core never imports views or services.

Services: authService (register/login/reset/Google/reauth), accountService (profile/email/password/methods/export/delete), mfaService (MFA completion, enrollment, management), sessionService (session/activity/revocation), workspaceService (team/workspace membership/access). All 44 original methods are moved; URL/method/body/session contract remains unchanged. request is the only browser fetch owner; it rejects paths outside the supported same-origin API/health namespace. No blanket retry or silent refresh/replay of sensitive writes. Caller must distinguish connection errors from confirmed session invalidation. ApiError.body is not safe to log.

## Naming and style

- PascalCase.jsx for React components; the principal function must match the filename. Route views use default exports; reusable UI uses named exports through components/ui/index.jsx. Hooks named useSomething.js. Service object name equals camelCase filename. Lowercase kebab-case for multi-function core modules; tests end in .test.js.
- Use explicit relative import extensions; no aliases until both Vite and Node tooling resolve them consistently. Avoid wildcard root barrels and circular dependencies. Only UI's public barrel re-exports its primitives.
- Each shared primitive owns its styles next to source: Button/Button.jsx + Button.module.css, Input/Input.jsx + Input.module.css; Select shares the input style intentionally. Use a semantic variant enum, not contradictory boolean flags. Button defaults to type=button; form submissions explicitly set type=submit. Forward native props including disabled, form, name, required, autocomplete, aria-*.
- styles/tokens.css owns primary, semantic color, typography, radius, control height; no duplicate token values per screen. Global styles currently retain shared patterns and legacy form/page selectors. Migrate these gradually to owner-specific modules, not wholesale renaming. A parent may set placement/width/gap but not override component colors or states. WorkspaceLayout still has scoped-by-name layout CSS pending module conversion. AuthLayout and AccountSettings use CSS Modules.
- CSS Modules for component-specific layout and states; global reset and patterns once at entry. Preserve focus-visible, keyboard access, contrast, and responsive behavior. No CSS global element reset that suppresses focus outlines. No arbitrary !important.
- Keep render-only components free of network/storage. Do not put business API URLs in JSX. State owned by the nearest coordinator/feature; don't turn all local state into global context. Avoid premature utility wrappers or singleton classes.

## Security and runtime

- frontend/index.html retains no-referrer. App sets document.title from route metadata only (never email, token or query). deploy/Caddyfile is the production edge for CSP, HSTS, nosniff, referrer-policy, frame policy, same-origin static SPA and /api proxy. Go ingress.go handles API security headers/request IDs and trusted proxy policy. Vite proxy is local, not production ingress.
- Go session_transport.go issues/revokes opaque per-session HttpOnly cookies. HTTPS policy uses Secure, SameSite=Strict, __Host- with Path=/ and no Domain; loopback HTTP uses development cookies. JS must never read/write auth cookies or construct Authorization headers. request sends X-BDSPro-Transport: cookie only for issuance, X-BDSPro-Session for the selected session ID, credentials: same-origin, cache: no-store, redirect: error and existing timeout. Selector is metadata, not authentication. Go validates exact Origin on unsafe calls and binds cookie credential to selected row. Session expiry and authorization are server decisions.
- core/session/session-store.js owns whitelisted candidate metadata + per-tab selection + invalidation hints. core/session/remembered-accounts.js owns remembered account metadata. No access/refresh tokens in localStorage/sessionStorage. core/security/auth-links.js captures mail-link fragments and OAuth query before rendering and removes them from history; OAuth browser/state proof is transient sessionStorage and consumed on callback. Registration browser proof is the existing short-lived localStorage exception in registration-proof.js, not a login credential. MFA login/enrollment validators remain in core/security; MFA secrets/recovery codes stay transient in feature memory. Do not put proof values in analytics, console, URL titles or error messages.
- Never place database/SMTP/Google client secrets, AUTH_OTP_KEY, MFA_TOTP_KEY or private keys in frontend or VITE_* vars; Vite exposes those to the bundle. No frontend .env required for current same-origin setup. Public config only in config/runtime.js; backend settings remain in Go environment.
- UI route guard is only a rendering condition. Account/permission validation must be enforced by Go on every protected API. No change to backend, schema, OAuth flow, cookies, session policy or business endpoints in FE-01.

## Development and gates

    cd frontend
    npm install
    npm test
    npm run build
    npm run dev

Current test layout: `frontend/tests/{unit,contract,architecture}/*.test.js`, executed by `npm test`; `scripts/auth-gate.sh --frontend-unit` delegates to that command. The explicit browser gate is `frontend/tests/browser/browser-gate.mjs`. Production `src/` contains no test entry files. Go tests remain alongside the package they test; database checks remain under `db/checks/`. New architecture.test.js checks import resolution and ownership; routes.test.js checks rendering policy; auth-links.test.js checks proof consumption; api.test.js adds non-API path rejection. Existing service/MFA/session tests keep their assertions.

Known gate debt: tests/browser/browser-gate.mjs contains older labels ('Đăng ký', 'Set up authenticator'), signup displayName input/POST assertion and older profile/account selectors. Current source has Create account, Enable 2FA and display name collected at onboarding. Do not weaken assertions to obtain a green run; reconcile with current backend requirements and execute full browser gate.

Next bounded steps (not completed): split remaining App identity orchestration and sensitive forms into independent views/hooks without prop-bag anti-pattern; add URL routing with React Router after callback, reload, back/forward and multi-account regression tests; migrate WorkspaceLayout/global legacy selectors; add TypeScript and lockfile/CI only with verified dependency resolution. Measure production bundle (vite build), request counts, React rendering and responsiveness before claiming performance improvements.

Acceptance: no backend/schema changes; 44 API calls remain mapped; no secret transport regression; keyboard/accessibility check; npm test and npm run build pass; real browser scenarios pass; route refresh and history verified before URL routing release. Use atomic commits and revert the failing commit rather than force-pushing dev.
