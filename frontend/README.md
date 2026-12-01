# BDSPro local authentication frontend

Development-only React/Vite client, no production token-storage decision. Node 22.12+.
Start backend at 127.0.0.1:8080 and Mailpit at localhost:8025. From frontend:
 
    npm install
    npm run dev

Open http://localhost:3000 (not 127.0.0.1:3000: OAuth state and sessionStorage are origin-specific).
Vite proxies /api, /health and /ready to the backend. No CORS change. npm run build builds static assets;
npm run preview provides a local preview with the same proxy, not a production deployment.

Google Cloud: configure a Web application client, External testing users if required, and exact authorized
redirect URI http://localhost:3000/auth/google/callback. Put GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,
GOOGLE_REDIRECT_URI in the backend .env, never frontend. Both Google signup and signin use intent login;
existing email requires password login and Link Google. On callback, link asks for current password
without persisting it across redirect. State is matched in sessionStorage; code/state stripped from URL.
Google-only users can use forgot to set a password via Mailpit. Browser session token uses sessionStorage by default or localStorage when Stay signed in is selected. Both are local-demo-only, not an approved production session storage design. Sign-up Username maps to the existing displayName field; no unique username contract. Email registration still requires OTP then explicit sign-in; the checkbox preference carries through that flow. Google signup passes the preference through its callback. M03 supersedes the original single-token storage: see the Session UX section below.

Email and reset challenges are separated in UI. On public forgot, 202 is deliberately generic; a fresh
token on cooldown/unknown email may be a decoy, not proof of a persisted challenge. If OTP does not arrive,
wait for cooldown and restart the flow. Resend uses the matching route and browser token; resend does not
replace a verified reset proof. OTP plaintext only in Mailpit; DB stores HMAC. The 24-hour check is based
on last send (inactivity, not an absolute lifetime); no schema change. Do not reuse an active proof after restart.

Checks: register -> resend after 60s -> reject old code -> verify new -> login -> me -> logout;
forgot -> resend -> verify -> reset -> old password denied -> new password accepted -> old session denied;
Google-first -> set password -> email login; email-first -> Google login returns link required -> password
login -> link Google with current password -> logout -> Google login returns same user ID. Test wrong
browser, repeated callback, cancelled consent, mismatched Google email, unconfigured Google, SMTP outage.

No npm lockfile yet: npm install must resolve dependencies locally; commit package-lock.json after validation.

## Google-first lifecycle (review candidate)
After applying migrations 000007 and 000008, a first authenticated session without a user_profiles row opens onboarding. Display name is stored in users; self-reported occupation is stored in user_profiles and is not an authorization role. Existing users without a profile see onboarding once too. The UI offers profile editing.

Google credentials and Google MFA are handled only by Google. OAuth state expires in 10 minutes, is consumed once, and timeout/cancellation offers retry. Google-first accounts have no password; unauthenticated login stays generic to avoid exposing credential state, while authenticated /me exposes hasPassword. Duplicate email signup is a field-level conflict. Google login and email login resolve the same user after recovery.

FRONTEND_URL defaults to http://localhost:3000; set the trusted origin explicitly for other environments. Forgot defaults to a reset email link, with OTP available separately. Link has a random 256-bit token stored only as hash in password_reset_links, expires after 24 hours, and is invalidated by a new link after cooldown or by successful reset. Link fragment is removed immediately and never sent in the frontend HTTP URL; validation is non-consuming, final POST /password/reset consumes both recovery methods and revokes all sessions. Plain-text email contains a clickable link. No fake CAPTCHA or API key/team features. Generic email-sent response does not promise delivery. Remembered account metadata and per-session credentials are separate; see M03 below. Source-only review; run sqlc generate, go build, migration up, npm build and real integration checks locally.

## M03 — Session UX
Requires migration 10 and M02 API. Active sessions lists real server data; revoke one/others/all requires confirmation. Session IDs identify credentials, not devices. Per-session storage entries allow multiple authenticated accounts: persistent entries in localStorage, nonpersistent entries in sessionStorage; selection is tab-specific. Add/switch detaches the view without revoking other sessions. A new tab can choose persistent entries; nonpersistent entries belong to that tab's storage (browser tab duplication may copy sessionStorage). A saved credential is only a candidate until server validation. No secret is sent in BroadcastChannel messages. Storage events and focus/visibility revalidate; visible selected session checked every 60s, not realtime across devices. Polling never extends idle time; trusted pointer/key input on authenticated visible screens triggers throttled activity. 401 invalid_session ends only the matching credential; network/5xx do not sign out. Explicit logout affects selected session only; reset is account-specific on server, and other browser credentials are checked rather than indiscriminately deleted. Legacy single-token browser storage is discarded on upgrade; old server sessions may remain until revoke or expiry. Sign in again and revoke old entries if needed. Bearer registry remains local-only and readable by JS; production cookie/CSRF and multi-account security design still open. No teams/workspace or password change in this phase.
