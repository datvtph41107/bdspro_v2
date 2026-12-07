# WS — Account, Team, Workspace and access architecture

Status: target architecture decision proposed for the next domain phase; WS-01 source checkpoint implements only the existing schema's chooser integration. Baseline d60aab6. No database migration or new role/authorization model in this checkpoint.

## Evidence and current model

Postman references (public product behavior, not internal implementation):
- https://learning.postman.com/docs/collaborating-in-postman/use-teams
- https://learning.postman.com/docs/collaborating-in-postman/using-workspaces/overview
- https://learning.postman.com/latest-v-12/docs/administration/managing-your-team/create-teams
- https://learning.postman.com/docs/administration/roles-and-permissions
- https://learning.postman.com/docs/getting-started/installation/account/manage

The supplied screenshot groups team-like choices by account email. It does not establish the server's session model or that all rows are child workspaces. Postman separates team ownership from workspace visibility and supports multiple accounts/teams and scoped roles. Its commercial limits and enterprise identity policies are not BDSPro requirements.

Repository evidence:
- db/migrations/000016..000018: workspaces(id, owner_user_id, kind, name, ...), workspace_memberships, workspace_invitations. Team is a kind=team workspace, not parent of other workspaces.
- db/query/workspace.sql CreateWorkspace explicitly prevents more than one personal workspace per user. PersonalWorkspace.jsx also limits creation. No independent teams table or child workspace ownership.
- workspace.go: workspaceMembership/workspaceAccess enforce owner/editor/viewer, team membership and grant. Member permission checks live on the server in sessionTx with workspace row lock.
- 000020 / db/query/workspace_session_grants.sql: team access per (workspace_id,session_id), non-renewable until min(session expiry, authenticated_at + 12h); revoke inserts terminal markers including for eligible sessions not yet entered. Membership removal revokes grants. Personal access uses ownership. Grant expiry does not itself end account session.
- browser_sessions.go returns cookie-verified account metadata only; /me/workspaces lists membership and invitations for explicitly selected session transport.
- frontend: ContinueAccount previously selects account only; useSessionController restores profile and enters Account or pending startup deep link. TeamPage owns actual team grant acquisition and fresh detail; teamSelection.ts stores tab-local hint, not entitlement. TeamList Switch currently changes team label without a distinct business workspace route. No business resource isolation claim is made.

## Target domain (do not implement speculative tables yet)

Account is identity. Team is a collaboration/ownership boundary. Workspace is a container for actual BDSPro business data (property lists, drafts, leads, future business modules). An account may own zero/many personal workspaces and belong to zero/many teams; a team may own zero/many workspaces. A workspace has exactly one ownership boundary (user OR team, not both). Visibility (team-wide or restricted) is separate from ownership. Personal-only means owner-only in initial release. Team-wide membership grants only the role explicitly defined by server; restricted workspace requires explicit membership and active team membership. No public/guest sharing or organization hierarchy until supported requirements. Team-owned data survives departure of an individual. No automatic copy/transfer of personal data on joining a team.

Proposed minimum role model (not existing API roles): team owner/admin/member, workspace editor/viewer and a scoped workspace manager capability; owner transfer guarded by recent verification and transaction. Decide whether admin can read restricted data explicitly; default deny unless explicit access, with separately audited recovery/admin actions. Do not infer business permissions from UI or global team selection. Backend effective permission = active authenticated user + exact ownership/membership + required grant/step-up + workspace role + operation/resource check. Existing owner/editor/viewer roles must be mapped explicitly, not silently broadened.

Session = account authentication credential. One account can have multiple device/browser sessions. Team access = optional additional grant, not a new login for each team/workspace. Active workspace = tab-local route context, not credential or authorization. Same-account switches retain account session; different account requires selecting verified existing session or explicit login. Sign out revokes selected account session; other accounts unaffected. Revoke team access does not revoke unrelated personal/team/account access. Current hard 12h grant remains until policy review (security benefit vs friction, possible configurable step-up for sensitive action instead). Never extend expired/revoked grant by refresh. Do not auto-issue grant just to populate chooser.

## Requirements and gates

| ID | Requirement | Acceptance / question |
|---|---|---|
| WS-01 | Current model chooser integration | Account grouped; explicit expand reads only that verified candidate, shows real personal/team labels and role; selecting team routes to exact team settings, fresh profile then existing team access; personal routes to existing singleton settings list; account default unchanged. No fake member counts, no invitation-as-access, no new credentials. |
| WS-02 | Domain separation | Decide standalone teams, team_memberships, workspaces owner boundary, restricted membership; current team IDs and dependent rows inventoried, no semantic rename only. |
| WS-03 | Personal multiple | Support meaningful independent personal projects, create/rename/delete exact workspace; no automatic default creation without explicit product decision; stable IDs/deep links. Remove singleton limitation only after new route/API and migration/compatibility decision. |
| WS-04 | Team workspace multiple | Team creates child workspace; each owned by team; membership and role model independent of creator. Decide default workspace creation and who can create. |
| WS-05 | Permission matrix | Enumerate list/read/create/update/delete/invite/transfer/share/export operations by actor and resource; default deny; enforce at handler/service/query for every request; 404 for nonmember where appropriate; tests ID tampering. |
| WS-06 | Context navigation | Canonical route includes workspace ID and parent team where necessary; validate relationship, no guessed IDs; distinguish account settings, team settings, workspace business home. Preserve tab-local context across reload only after server validation. |
| WS-07 | Chooser hierarchy | Account -> personal or team -> workspace. Lazy expand one candidate; eventually compact team/workspace rows with server-authorized summaries. Empty personal/team states offer real create/join actions. Last location is hint only; explicit choice overrides old deep link. |
| WS-08 | Same-account switch | Switch workspace without reauthentication unless team grant/step-up required; stop obsolete reads, reset local drafts only after explicit switch, warn before discarding unsaved work; maintain shell. |
| WS-09 | Cross-account switch | Confirm exact candidate profile, reset scoped caches, never reuse previous account's workspace or proof; multiple sessions for same account may have different team grant status. Do not silently substitute another session to bypass revoked grant. |
| WS-10 | Grant lifecycle | Review current 12h non-renewable team grant against actual enterprise risk; distinguish not-yet-issued/expired/revoked/removed and network failure; step-up or explicit sign-in when required. No grants per child workspace by default; retain backend authority. |
| WS-11 | Membership lifecycle | Invite -> accept -> membership; remove/leave/role change immediately affect subsequent API access, revoke related grants if required; owner must transfer or delete only if safe; pending invite isn't membership. |
| WS-12 | Resource isolation | Every business table/query has canonical workspace ownership; IDOR and cross-tenant join tests; data export/search/notifications/cache keys include correct scope. Database transaction and relevant locks/constraints/indexes planned per migration. |
| WS-13 | Cache / concurrency | Account cache scope and workspace cache scope separate. Abort obsolete reads, fence result by account+workspace+visit, no auto-replay mutations; cross-tab revocation reconciles against server; membership changes invalidate list/detail. |
| WS-14 | Migration and compatibility | Inventory existing records, grant and invitation dependencies, generated sqlc, delete/export handlers; map old personal rows, old team workspace -> team and initial workspace preserving references; count/ownership/grant parity before and after, rollback and backup. No destructive rewrite of existing migrations without explicit reset decision. |
| WS-15 | UX and acceptance | Direct URL, multiple accounts, A owns personal P1/P2 and member T1/T2, viewer vs editor, invite pending, removed member, expired/revoked grant, no sessions, offline, A/B tabs, back/forward, reload, stale responses and unsaved draft. Measure requests, render/mount, query counts, p50/p95 under same workload. |

## Decisions and open questions before schema implementation

- Do real business objects need workspace separation now? Which listing, client, task and data-export objects are personal vs team-owned? Who can move an object and what happens to related records? Do not build arbitrary business modules merely for a chooser.
- Is personal workspace private by default (recommended) and is shared personal data converted/copied explicitly? Do users need multiple independent personal projects rather than folders/tags?
- Is team an organization/legal owner or a temporary collaboration group? Do admins need access to all private projects? Default deny and a documented auditable override if required.
- Are team-wide workspace roles inherited or explicitly assigned? Need small role matrix before schema migration. Avoid generalized permission engines and arbitrary role names for initial release.
- Is non-renewable 12h team grant justified by threat model? It provides separate revocation but adds reauth friction and DB writes. Measure before changing; current source stays unchanged.
- Define deletion/retention, last owner, invitation acceptance, member removal and transfer under concurrent requests. Use transaction + uniqueness/index constraints appropriate to invariants, consistent with migration approach.
- Keep account/session, context and permissions separate; no new URL authFlowId, no token per workspace, no global active workspace on account row, no frontend-only permissions.

## WS-01 implementation contract and limits

ContinueAccount reads one explicitly expanded account using workspaceService.list and existing useScopedRead. It receives the existing /me/workspaces response, displays workspaces only (not invitation rows); endpoint already returns invitations, not a new minimal chooser projection. Abort on unmount, fence by candidate identity/email, route and restore revisions; invalid session triggers candidate recheck. No additional browser persistence, Redux slice, credential or grant. Reuse schema decoder and HTTP transport. Explicit workspaceEntryTarget maps team to /workspaces/:teamId/settings/profile; that page obtains/rechecks grant server-side; personal maps to /workspaces/personal (singleton settings list, not exact personal object deep link). Continue account button retains existing behavior. No claims of actual business workspace home or new multi-personal support yet. If no workspaces, show empty and allow ordinary account continuation. Network error permits retry, never equate to no membership. Team label can only be confirmed by existing TeamPage, not chooser list. A revoked team access remains denied under existing grant rules; selection of account does not imply team admission.

Unit route target tests added. Browser integration and Go/database tests not run in source-first checkpoint. Next checkpoint WS-02/03/04: finalize role and ownership decisions, inventory legacy data and API consumers, prepare non-destructive migration plan and a real workspace route before broadening creation. OT-16 onward remains tracked separately; no claim of full acceptance.
