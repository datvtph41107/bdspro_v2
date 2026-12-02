# FE-02 — Frontend runtime and engineering foundation

Base: dev bebc3e76d7c82a8d4055586b7afe47d8f60637e7. User explicitly requested frontend implementation. Main workflow documents require unverified work on one topic branch; no merge to dev/main in this checkpoint. Scope frontend only. No dependency, backend endpoint, DB, OAuth issuance policy, cookie, OTP lifetime, session lifetime or MFA algorithm change.

## Requirement and acceptance checklist

States: IMPLEMENTED = source exists, VERIFIED-ISOLATED = named isolated test passed, OPEN = acceptance not demonstrated. Do not call the entire requirement DONE before full build/browser gates.

| ID | Requirement | Implementation / acceptance | State |
|---|---|---|---|
| FE-02.01 | Start one document runtime; resolve initial route once | main.jsx -> bootstrap.js -> initial-page.js; public profile skips session restoration; callback scrub precedes storage/resource work; startup error safe text | IMPLEMENTED / VERIFIED-ISOLATED (route policy + link readers) |
| FE-02.02 | No idle countdown work | useCountdown(activeClock); timer only when proof clock or active cooldown; cleanup when inactive/unmounted; verify React render/timer behavior | IMPLEMENTED / browser OPEN |
| FE-02.03 | Exclusive operation always releases lock | useAction capture within try/finally; check capture failure and rapid double submit in React | IMPLEMENTED / React OPEN |
| FE-02.04 | Transport owns headers, policy, timeout and cancellation | core/http/api.js -> request.js -> policy.js; abort before fetch and after headers stays abort; no false invalid_session; request ID retained for malformed response | IMPLEMENTED / VERIFIED-ISOLATED |
| FE-02.05 | Scoped reads cancel on page/session change | useSession -> accountService.profile(id,{signal}); useStepUp -> mfaService.mfaStatus(id,{signal}); server remains authority | IMPLEMENTED / browser OPEN |
| FE-02.06 | Registration has one state owner | useRegistration, registration-proof.js, auth.contract.js; App owns navigation/error boundary; verify register, resend, expiry, delivery failure, same-browser link, no session issuance | IMPLEMENTED / timing VERIFIED-ISOLATED; integrated flows OPEN |
| FE-02.07 | Feedback belongs to flow | feedback.registration, feedback.stepUp, en/vi parity; no repeated alias table | IMPLEMENTED / full resource suite OPEN |
| FE-02.08 | Enforce owner boundaries | architecture.test.js; npm run check = tests then build; no direct transport or bootstrap consumers outside owner | IMPLEMENTED / full gate OPEN |
| FE-02.09 | Remaining App coordination | review account mutation state, sign-in/OAuth flow, route status views and per-feature loading ownership individually; avoid giant prop bag/global store | OPEN |
| FE-02.10 | Contract completeness and tooling | inventory remaining unvalidated successful responses against Go handlers; test decoders and keep protocol codes stable; generate lockfile with local npm; review lint/type checks | OPEN |
| FE-02.11 | Browser and deployment acceptance | existing browser gate selectors/fixtures reconciliation; real Chromium and Mailpit local; inspect light/dark/accessibility, request counts and React profiles; production security separate | OPEN |

## Code ownership and public contracts

| Owner | Public contract | Lifecycle / prohibited responsibility |
|---|---|---|
| main.jsx | start document | create root once; consume proofs before await; initialize appearance/language; render once; no feature API calls |
| app/bootstrap.js | bootstrap() | capture initial record, requested route, initial page and session runtime once; no JSX |
| app/initial-page.js | resolveInitialPage(runtime, hasCandidates, protectedPages) | pure policy, no I/O or authorization |
| routes/pages.js, history.js, usePage.js | metadata, URL mapping, React navigation | route controls rendering only, not permission |
| core/http/api.js | api.public, api.issuance.post, api.session(id), api.ready | explicit policy and captured session; no implicit mutable global session or generic retries |
| core/http/request.js, policy.js, error.js | internal transport and error semantics | single fetch owner; caller cancellation + timeout; never log response body, proofs or credentials |
| services/*Service.js | domain methods | endpoint and wire contract only; read methods accept optional cancellation when needed |
| services/contracts | decoders and JSDoc | validate wire shape, never authorize |
| core/session, core/security | candidate metadata, proof handling, runtime | server validates access; no React/feature import; no JS bearer/cookie manipulation |
| hooks/useSession.js | presentation selection and profile restore | coordinate existing runtime, cancel obsolete profile read |
| hooks/useStepUp.js | stepUpReady, stepUpDisabled, stepUpBody | scoped read to selected record and page; UI gate only |
| hooks/useRegistration.js | begin, check, verifyLink, resend, submitCode, clear | code/challenge/link state, timing, registration feedback; caller owns navigation and action error boundary |
| hooks/useCountdown.js | now, seconds, cooldown, clearCountdown | active clock only; server TTL authoritative |
| hooks/useAction.js | perform, busy, inFlight | exclusive UI action; finally releases; not a network retry or transaction |
| core/i18n, core/preferences | initialize once, read cached snapshots, subscribe | no request from each view, no account authority |
| layouts, views, components | React UI | local stylesheet, resources, native controls via UI kit; no raw HTTP or credential storage |

Core never imports feature or service implementation. Services never import React/UI. App composes; feature hooks own related state; view props are explicit. An internal method stays private until another caller needs a supported contract. Prefer named operations with one semantic purpose. Do not introduce a base class, DI container, repository wrapper, common utils dump, arbitrary file count target, new state manager or new routing library without actual requirement.

## Trace and rationale

- Before: App evaluated initial page expression and registry reads on render (even after usePage initialization). After: bootstrap resolves once, pure policy test covers 12 cases. Browser data may change later; session monitor remains authoritative.
- Before: useCountdown had unconditional 1-second setInterval in App. After: interval enabled only for MFA login/enrollment, registration code or pending cooldown. Idle account pages no longer get that clock tick. Not a benchmark of overall rendering.
- Before: capture() before try could leave inFlight true. After: capture and start inside try, finally clears state. No automatic replay.
- Before: response.json() catch converted cancellation to unexpected_response. After: combined AbortSignal checked before fetch and after/body-read errors; true malformed HTTP response retains status/request ID. MDN documents body read cancellation: https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal . No session expiration inferred from abort.
- Before: App held registration code/challenge/link and repeated timing parse. After: one hook owns attempt lifecycle and contract decoder; same backend status, TTL and proof storage.
- Before: step-up effect in App only ignored late response. After: hook owns request cleanup, checks current page and matching record before applying. React effect lifecycle: https://react.dev/learn/lifecycle-of-reactive-effects ; cleanup is necessary but does not undo a server mutation. Only cancel reads in this checkpoint.
- Existing immutable i18n/preferences store matches https://react.dev/reference/react/useSyncExternalStore ; no extra runtime store or DI.

## Developer workflow

1. Start from requirement and actual current source; identify owner and caller/callee before editing.
2. Add endpoint to relevant service only when backend contract exists. Example: accountService.profile(sessionId, {signal}) -> api.session(sessionId).get('/me/profile', options).then(decodeProfile). Do not write headers in views.
3. For page-specific reads, create an AbortController in the effect, forward signal through service and clean up; still guard identity/scope before state commit. Never treat cancellation as success or rollback.
4. For mutations use existing perform/action boundary. Explicit user event, no blanket retries. Preserve server error codes, show localized feedback. Add resource to nested en/vi, keep placeholder parity. Shared styles use global tokens; local CSS stays with owner.
5. Debug: Network tab, path/method/status/request ID, Initiator stack and React Profiler. Do not copy request cookies, payloads, OTPs, credentials or entire error body to logs/docs. Inspect a failing decoder in services/contracts and Go handler contract.
6. From frontend: npm install when dependencies need installation; npm run check; npm run dev. Targeted tests: node --test src/initial-page.test.js src/auth-links.test.js src/registration-contract.test.js src/api.test.js. npm run build is JSX/bundle gate, node tests are not a substitute. No lockfile at base; reproducible dependency resolution remains OPEN. Existing root browser gate needs disposable local environment and current selectors/fixtures; no production credentials.
7. Check diff against base, review one requirement, run acceptance before integrating dev. No force push; revert coherent commit or discard topic if needed.

## Executed evidence, limitations

Node 22.16.0 isolated copies of initial-page.js, initial-page.test.js, auth.contract.js, registration-contract.test.js, auth-links.js and auth-links.test.js matched exact Git blob SHA at 062e91f. node --test: 6 pass, 0 fail (12 route cases inside one test). HTTP request.js, api.js, policy.js, error.js and http.config.js also matched exact Git blob SHA. HTTP fixture uses mocked fetch and a stub getSnapshot returning vi; 2 pass, 0 fail (abort before fetch, abort while reading body, malformed 401 with request ID, transport/locale headers). Not the full API suite or browser. Full repository checkout unavailable: git ls-remote failed DNS for github.com; no Vite build or React runtime measured. GitHub connector full-tree read attempted but tool call limit interrupted; no exhaustive source audit claimed. No live requests, provider, DB, mail or production verification. New architecture test added but not executed on full tree. Remaining App coordination, comprehensive response contracts, stale async mutation review, formatting/lint/lockfile and visual/browser acceptance explicitly OPEN.
