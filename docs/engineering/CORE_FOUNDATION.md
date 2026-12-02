# BDSPro frontend — Core Foundation implementation

Status: implemented source on dev; build, unit tests and browser tests deferred by request. FE-01 is the historical structural baseline.

## Initialization and dependency boundaries

main.jsx loads tokens, document reset and shared patterns; bootstrap() consumes auth callbacks and browser metadata before React mounts, then injects server operations into createSessionRuntime. No secrets are initialized in the browser.

    main -> bootstrap -> App
    App -> routes + layouts + views
    App -> hooks/useSession + hooks/useAction + domain actions
    domain actions/views -> services -> core/http/api -> request -> Fetch
    bootstrap -> core/session/session (injected server operations)
    core/security and core/session -> browser proof/metadata ownership

## HTTP and contracts

    api.public.post('/auth/register', body)
    api.issuance.post('/auth/login', body)
    api.session(sessionId).get('/me/profile')

http.config.js owns prefix, timeout, selector headers and issuance allowlist. policy.js owns mutually exclusive policies. api.js provides configured get/post/put/patch/delete and explicit session capture; issuance only exposes POST and allows three server endpoints. request.js is the only Fetch owner; error.js owns ApiError and session invalidation classification. No retry, replay, mutable global session lookup or JS auth cookies. Same-origin, no-store and redirect:error are retained. Response status, body, Retry-After and request ID are preserved.

All 44 service methods use the client. services/contracts defines JSDoc wire types and runtime decoders for user/profile/session/MFA status/sign-in methods/workspace list/detail/history/export/deletion. Other mutation checks remain in existing workflows. This is not a complete TypeScript migration or full field-by-field schema validation.

## Session and security

session.js owns inspection, acceptance, candidate verification, invalidation, focus/visibility/polling, broadcast hints and trusted user activity throttling. useSession owns selected record, canonical user, registry snapshot and restoration; navigation/form cleanup are presentation callbacks. Domain actions own multi-call workflows and retain explicit session snapshots. useAction owns exclusive async operation lifecycle. Backend remains authoritative; cookie policy, authorization, proof persistence and callback URLs are retained. No database/backend changes.

## Route and view ownership

routes/pages.js owns route title, layout, stable path, compact frame and activity policy. history.js owns browser URLs; usePage owns navigation state/popstate. Stable public and authenticated pages have URL paths, but proof and mutation states remain transient. Protected deep links require selected-session and profile validation. PageFrame owns title and page frame; AuthLayout and WorkspaceLayout own shell CSS Modules. Distinct forms are in auth/account/security views; Form supplies native submit/back behavior, StepUpFields belongs to security. App still coordinates identity flow and composes route views; some confirmation states remain inline.

## Styling and coding conventions

tokens.css owns design tokens; global.css owns document reset/defaults; patterns.css owns intentional shared form/page/list patterns. Component/view/layout CSS Modules own scoped selectors. Legacy shared class names remain for existing screens and browser selectors. Use PascalCase for components/files, named exports for shared components, default exports for views, camelCase service names, kebab-case multi-function technical modules and domain.contract.js for wire contracts. Explicit relative imports with extensions. New business endpoint: contract -> service -> domain action (if multiple operations) -> view. No direct fetch or auth headers in a view; no hidden retry of mutations; do not log proofs or response bodies.

## Decisions and validation deferred

Native History API is used instead of adding React Router before integration review. Existing React/Vite/JS/CSS Modules dependencies are unchanged. JSDoc types are not compiler-enforced until TypeScript tooling is introduced. Build/test/E2E, full browser gate reconciliation, accessibility and multi-account race checks remain required before production. No runtime performance improvement is claimed.
