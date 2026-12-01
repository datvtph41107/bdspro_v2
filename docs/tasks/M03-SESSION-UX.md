# M03 — Session UX & multiple accounts
Status: implemented, NOT VERIFIED. Base c689d69. M01/M02 verification remains pending. No backend or schema change. Browser-readable bearer transport deliberately retained for local demo, not a production security decision.

## Mechanism
session-store.js stores separate records by server session ID, selected ID in sessionStorage, metadata separate from credentials. A persistent record is discoverable in another tab; nonpersistent record is scoped to tab storage (duplication caveat). Continue verifies with GET /auth/session then loads profile before protected screen. Add/switch preserves other credentials. Legacy single token discarded locally; server session not automatically revoked. No new server login on switch to valid credential.
ActiveSessions.jsx uses list/revoke endpoints; client label derived from untrusted User-Agent. App responds to 401 invalid_session only for exact token; best-effort reason from status endpoint; network/5xx retained as connection warning. No token in synchronization messages. Other devices detected on visible polling/focus/next protected request, not server push. Activity on trusted pointer/keyboard input, throttled once per minute per tab and server. No background polling activity. Existing Google and recovery endpoints unchanged. No production cookie decision, no session retention policy, no tab leader election. Metadata may be stale; account chooser checks candidates on entry/focus, and selection always validates. Cross-tab localStorage metadata writes are best effort; backend is authoritative.
 
## Acceptance (pending runtime)
1. Apply M01/M02 lab checks and migration 10 first. npm install, npm run build, run frontend.
2. Sign in A with Stay signed in, add B, switch A/B without new login; verify /me identity, no profile leak, reload selected tab. Open another tab, choose A. Nonpersistent login does not automatically appear in unrelated tabs.
3. Revoke B's session for the same account from a different session; target tab shows expired on sync/focus; unrelated account remains valid. Try revoke another account via API -> 404.
4. Sign out selected A; another tab using same credential detects invalidation; another account B remains available. Revoke others retains current, revoke all clears server sessions.
5. Reset A via Mailpit link while B is selected in another tab; A's old tokens invalid, B still valid. Test OTP recovery too. Public forgot does not revoke. Verify reset success and continue with new password.
6. Disconnect backend: no credential removal, connection warning; reconnect and verify. Expire idle/absolute in lab and check reason. Polling doesn't extend idle; user action does.
7. Google login with A/B, link from selected account, callback timeout, cancellation, onboarding profile and duplicate email signup regression.
8. Inspect storage and events: no password or token in BroadcastChannel payload; no credential in UI/session list. Browser storage intentionally holds bearer in local demo.
9. Confirm production build and actual browser tests. No claim of verification until real outputs.
