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
Google-only users can use forgot to set a password via Mailpit. Browser session token uses sessionStorage by default or localStorage when Stay signed in is selected. Both are local-demo-only, not an approved production session storage design. Sign-up Username maps to the existing displayName field; no unique username contract. Email registration still requires OTP then explicit sign-in; the checkbox preference carries through that flow. Google signup passes the preference through its callback. Logout and password reset clear both storage locations. Backend session expiry is unchanged.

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
