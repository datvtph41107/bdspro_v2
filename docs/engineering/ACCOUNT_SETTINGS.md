# Account settings and notification preferences

Visual reference: five user-supplied Postman screenshots, December 2, 2026. Workspace uses neutral chrome and flat settings rows. No provider integration is claimed until a server implementation exists.

Migration 30 adds user-scoped notification preference overrides, with FK cascade on account deletion. GET /api/v1/me/notification-preferences reads the catalog plus saved overrides; PUT accepts {topic,channel,enabled} and returns the canonical snapshot. Both use existing authenticated sessionTx, not caller-provided user IDs. Security mail, verification and recovery remain mandatory. deliveryAvailable=false: notification event delivery, inbox, digests, Slack and Teams integration are not part of this settings persistence change.

Migration 31 extends user_profiles. GET /api/v1/me/profile returns details. PUT accepts optional details; older clients omitting details preserve them. Public profiles default private. GET /api/v1/profiles/{username} exposes only opted-in display name, username, bio and public links; never email, role, credentials, sessions or other account information. Private and absent profiles both return 404. Account export includes saved settings. Avatar and cover are default presentation, not upload endpoints.

SQL query sources and matching bindings are committed together. SQLC bindings were edited to match the queries without invoking the generator. Regenerate with make sqlc and review generated diff before release. No migrations have been applied to the user's database.

## Frontend

The signed-in shell uses 44px header, 16vw sidebar (220–312px), 1140px content maximum, #f9f9f9 chrome, #e7e7e7 selection, flat 86px settings rows, orange primary actions, neutral secondary actions and blue checkboxes. Auth styling stays separate. The visual targets come from uploaded references at different zooms; no pixel-diff/browser screenshot was performed.

Sidebar: Profile, Account, Notifications, Active sessions, Teams, Authorized apps, API keys (disabled: no API-key implementation). Sign-in methods is no longer a standalone page; Authorized apps manages the Google sign-in connection only. Export Data opens an account-local modal with security history; there is no separate Account data route. MFA remains under Account. Team-specific session revocation remains in Teams; account-wide controls must not be labeled team-only.

Notifications uses server catalog and updates one preference per request, without optimistic success. Profile uses existing save workflow with optional details and public route /u/{username}. Public route intentionally bypasses auth bootstrap; private profiles and missing profiles return the same 404. Default profile illustration is not an upload control. Slack/Teams cards are disabled; no fake integration or delivery. API keys and billing have no active controls. No runtime testing or migration execution in this change set.
