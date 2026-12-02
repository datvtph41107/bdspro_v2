# Account settings and notification preferences

Visual reference: five user-supplied Postman screenshots, December 2, 2026. Workspace uses neutral chrome and flat settings rows. No provider integration is claimed until a server implementation exists.

Migration 30 adds user-scoped notification preference overrides, with FK cascade on account deletion. GET /api/v1/me/notification-preferences reads the catalog plus saved overrides; PUT accepts {topic,channel,enabled} and returns the canonical snapshot. Both use existing authenticated sessionTx, not caller-provided user IDs. Security mail, verification and recovery remain mandatory. deliveryAvailable=false: notification event delivery, inbox, digests, Slack and Teams integration are not part of this settings persistence change.

Migration 31 extends user_profiles. GET /api/v1/me/profile returns details. PUT accepts optional details; older clients omitting details preserve them. Public profiles default private. GET /api/v1/profiles/{username} exposes only opted-in display name, username, bio and public links; never email, role, credentials, sessions or other account information. Private and absent profiles both return 404. Account export includes saved settings. Avatar and cover are default presentation, not upload endpoints.

SQL query sources and matching bindings are committed together. SQLC bindings were edited to match the queries without invoking the generator. Regenerate with make sqlc and review generated diff before release. No migrations have been applied to the user's database.
