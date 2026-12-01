# BDSPro local authentication frontend

Development React/Vite client. Node 22.12+. Backend at 127.0.0.1:8080, Mailpit localhost:8025.

    npm install
    npm run dev
    npm test
    npm run build

Open http://localhost:3000; set FRONTEND_URL=http://localhost:3000 on the backend. Vite proxies /api, /health and /ready to Go; no CORS grants. npm run preview is local, not production ingress. Apply migrations through version 15 and use SQLC v1.31.1 generated bindings.

## Authentication
Email signup uses 6-digit code or Verify Email link, 10-minute expiry, 60-second resend, browser-bound proof and completion receipt. After verification, sign in explicitly. Username form still maps to displayName; unique username login is future work. Google signup/login both use intent login, with state/PKCE/browser proof stored for callback. Configure a Web application OAuth client and exact redirect URI http://localhost:3000/auth/google/callback; backend environment only for client secret. Google first signup has no BDSPro OTP. Existing local email still requires password login and explicit Google linking, which ends prior sessions. Google-first can set password using recovery. Forgot password uses only 30-minute reset link (generic response, no delivery guarantee); successful reset revokes all old sessions. Email change still dual-code pending replacement. No fake CAPTCHA.

## SEC-02 browser transport
Browser login and Google login callback request cookie transport. Go sets per-session HttpOnly cookie; HTTPS uses Secure, SameSite Strict, __Host- prefix and no Domain; loopback local HTTP uses distinct development cookie. Session ID (not credential) selects the cookie through X-BDSPro-Session. Unsafe requests require exact FRONTEND_URL Origin. React does not receive or persist access tokens, uses same-origin fetch, and rejects redirects. Registry v3 stores only allowlisted account/session metadata in localStorage (short and remembered), selection is tab-specific in sessionStorage. Short cookie has no persistent expiry, but browser session restore may retain session cookies; backend 30-minute idle/12-hour absolute is authoritative. Remembered 24-hour idle/7-day absolute remains unchanged. All candidates are verified against backend; storage does not grant access. Profile checks matching user ID, status checks session ID/creation time/mode. Browser storage contains separate registration/OAuth proofs, not session bearer tokens; these flows still need review.

Upgrade clears v1 and v2 bearer entries in the current browser storage and requires fresh sign-in. Other open old frontend tabs must reload; old backend bearer sessions remain valid until revoked/expired, so review Active sessions and revoke old sessions. API bearer compatibility remains deliberately; no production deployment approval. Cookie registry soft cap 8; expired/invalid cookies reclaimed on admission, active unused sessions require explicit logout/revoke. Concurrent admissions can exceed soft cap. If storage is cleared or response lost, active cookies can remain without UI metadata until expiry; use session management or browser site-data clearing (latter does not revoke server sessions). No live browser acceptance yet.

## Session UX checks
Add/switch accounts preserves independent cookies; selected session ID is tab-specific. Focus/visibility and invalidation hints revalidate; polling status does not extend idle; trusted pointer/key activity is throttled. 401 invalid_session only invalidates matching metadata; ordinary network failure is not logout. Logout/revoke and credential mutations clear selected cookie; other revoked cookies cleared on status check. Active sessions lists actual server data, device names inferred from User-Agent. Verify two accounts in two tabs, reload/continue, revoke single/others/all, reset password and other-account isolation, browser close/reopen, Google callback/link, cancellation, SMTP and Mailpit flows. Production requires HTTPS same-origin ingress and external/browser acceptance. Team/workspace scope is not implemented.

See docs/tasks/RQ-IAM-SECURITY-POLICY.md for evidence and pending gates.

## Browser acceptance (SEC-02.3)
From repository root, with Docker, Go, SQLC, migrate and Node available, run `bash scripts/auth-gate.sh --browser`. It archives committed HEAD, builds React, runs the normal integration gate, installs pinned Playwright into the disposable archive only, and runs Chromium against the real router and built app on ephemeral HTTPS loopback. On Linux, browser OS dependencies must be available; CI sets BDS_BROWSER_INSTALL_DEPS=1 to install them explicitly. No working .env, provider credentials or persistent database are used. SMTP intentionally disabled; accounts are synthetic preverified fixtures, so this does not test signup mail delivery. Browser certificate exception is test-only. Cross-origin attempt uses a separate local TLS origin; no external browser network permitted. No browser traces/cookie dumps uploaded. See security policy for current acceptance status.
