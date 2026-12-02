# Signed-in workspace UI

Reference: supplied Postman Account screenshot (2026-12-02); official navigation https://learning.postman.com/docs/getting-started/basics/navigating-postman/ and settings https://learning.postman.com/docs/getting-started/installation/account/settings/.

After verified session and completed onboarding, App opens Account inside a full-viewport signed-in shell, including top navigation, account menu, sidebar and main settings area. Initial authentication and onboarding remain separate. No changes to backend routes, database, authentication or session policy.

WorkspaceShell owns layout; AccountSettings owns email draft and reads real team membership to disable deletion while responsibilities remain. Server independently enforces deletion. Export Data opens existing account export/security history screen; it is not an export of arbitrary workspace business data. Existing password and email reauthentication screens, sign-in methods, session management, profile and team functions remain available. New MFA enrollment is not exposed when the server says it is unavailable; existing active MFA management is retained. For Google-only email changes, current-mailbox proof remains required before entering the new address.

No nonfunctional search, upgrade, notification, API key, or external app menus. No Postman logo/assets or new dependency. BDSPro uses neutral layout and its existing orange action accent. Small-screen navigation wraps into a horizontally scrollable strip. Code-only review; no build, tests, browser verification, migration or CI performed.
