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

## WS-02/03/05/06 — canonical personal detail and migration preflight (baseline 0d735f3)

Implemented: /workspaces/personal/:workspaceId is a real private settings route, not another credential or a team ID. The existing PersonalWorkspace view uses Redux navigation workspaceId instead of detailID state/ref; list -> detail, Continue selection, reload and browser history use canonical route parsing. PageVisitBoundary resets the local visit when the ID changes, preserving the shared shell. A detail read uses the existing exact-ID endpoint, confirmed account session, scoped abort and stale result fences; only owner/personal/ownerID-matching responses render. URL IDs are navigation intent, not access evidence. Directly opening another user's ID cannot override backend checks. No API, schema, grant policy or dependency change. Personal header hides the remembered team label, without treating a stored hint as authorization or clearing other team memberships. Personal singleton restriction in the SQL source/UI stays in place pending regeneration and business acceptance. Existing multiple personal rows (if any) are still individually navigable. No child team workspace creation yet.

### Blocking evidence: SQL source versus generated code

At baseline, db/query/workspace.sql CreateWorkspace includes NOT EXISTS for personal, whereas db/sqlc/workspace.sql.go createWorkspace INSERT uses VALUES without the guard. DeleteWorkspace and DeleteConfirmedEmptyTeam are :one CTEs with membership/invitation/grant cleanup in SQL source, but the checked-in Go file has older :execrows simple DELETE statements. This is a correctness and deployment issue, not simply style. Makefile already pins sqlc v1.31.1 and make server/build call sqlc generate first; do not infer which artifact is deployed or that the checked-in Go can compile without generation. No hand-edit of generated files in this checkpoint. Before backend implementation: reproduce generation with the pinned tool, inspect the complete generated diff, confirm build and database integration, and establish whether existing data contains multiple personal rows or orphan records. Do not silently delete or merge anomalous records.

### Domain separation decision draft (not schema yet)

Target: standalone teams with canonical owner, team_memberships for nonowners, workspaces with exactly one owner boundary (user OR team); no duplicated team owner as a second membership row. Existing owner/editor/viewer must preserve their effective rights on migrated legacy resources: team owner retains ownership; legacy editor/viewer retain editor/viewer access to migrated default child, without automatic new admin powers. New team membership role and workspace permission matrix require explicit decisions for future workspace creation, restricted visibility and recovery. No blanket inherited read of restricted content. Account session stays unchanged; the 12h grant currently names legacy workspace/team and should migrate to team boundary if retained. Preserve every revoked marker and expiry; do not reissue grants on migration. No per-child credential. Team membership removal affects all child workspace access; child membership removal affects only that workspace. Workspace deletion cannot delete a team. Account deletion must resolve team ownership/membership first and remove only personal data and account-specific references; document data retention for actual business resources before destructive operations.

### Safe migration sequence and requirement gate

1. WS-14a — synchronize generated SQL and inventory deployed schema/version; run read-only docs/engineering/sql/workspace-migration-preflight.sql on restored staging snapshot; count anomalies and stop on unresolved ownership/orphan/role mismatches. Counts of multiple personal rows and revoked markers are informational, not automatic repair instructions. Audit all callers including account deletion and grant expiry. No live migration in this checkpoint.
2. WS-02 — agree role matrix, ownership and lifecycle; design additive one-table-per-migration files for teams, memberships and required new ownership relations. Choose canonical identifiers and preserve legacy workspace IDs for existing references. Do not create unused shadow tables or duplicate writers simply to reach a diagram.
3. WS-14b — in staged migration/cutover, map each legacy team row to a team and an initial child workspace only if needed for compatibility; map invitation/member/grant ownership separately. Preserve old IDs or explicit deterministic mapping; compare row counts, effective permissions, revoked/expiry parity. Back up and test restore; no irreversible down migration once new writes exist unless a verified conversion exists.
4. WS-03 — only remove personal singleton guard from SQL + regenerate + handler + UI together after routes, quotas/limits if needed and deletion behavior are approved; no new default workspace without product decision. Verify concurrent create, exact-ID rename/delete, no foreign ownership, account deletion cleanup.
5. WS-04/05 — implement team child workspace create/list/read/edit/delete using backend membership/grant + workspace access checks in one transaction; reject guessed parent-child pairing. New team IDs and workspace IDs are different subjects; legacy team routes remain compatible until cutover. No business resources wired to an ambiguous ID.
6. WS-06/07/08 — extend canonical route with both teamId and workspaceId only for a real child workspace; chooser displays authorized summaries, active personal/team context separate, abort old reads, reset drafts deliberately. No data prefetch before verified scope. Keep legacy team settings route behavior until new route contract.

Acceptance added: route mapping, ID bounds, exact identity comparison, guest rejection retaining personal ID and no-selection guard. Manual/browser gates: open personal detail from list and chooser, reload, Back/Forward, switch account, malformed/foreign/legacy-team IDs, disabled sensitive read, no stale result and no extra login. SQL preflight has not been run on actual database. Unit/browser/build not executed. WS-02 and WS-05 are design checkpoints only; WS-03 create multiple and WS-04 remain blocked pending backend generation and domain decisions. No claim of completed multi-workspace model.

## WS-14a — SQLC consistency operational checkpoint (baseline d1c2916)

The previous inspection is expanded to seven query modules. Name/annotation inventory (not full semantic comparison):

| Source | Named queries | Checked-in generated query names | Observed drift |
|---|---:|---:|---|
| workspace | 24 | 24 | PutWorkspaceInvitation, DeleteWorkspace, DeleteConfirmedEmptyTeam :one vs :execrows; SQL content also differs |
| workspace_session_grants | 3 | 3 | matching names/annotations only |
| account_lifecycle | 9 | 8 | missing LockUserForDeletion |
| sessions | 9 | 9 | matching names/annotations only |
| maintenance | 13 | 0 | missing generated file |
| mfa_key_lifecycle | 4 | 0 | missing generated file |
| sign_in_browsers | 3 | 0 | missing generated file |

A total of 21 missing named queries and three annotation mismatches in this inspected subset; other content differences can exist. Full regeneration is authoritative. Never hand-edit db/sqlc or add local copies of queries to compensate. The active deployment artifact was not inspected.

### Operational contract

- scripts/sqlc.sh is the single owner of the existing v1.31.1 pin and generation/check command. Makefile delegates make sqlc (generate) and make sqlc-check (isolated clean generation and directory comparison). Both targets can run without .env. Runtime and migration targets retain existing .env inclusion.
- Existing scripts/auth-gate.sh uses the same checker inside its isolated archived snapshot. No new CI, pipeline, Go dependency, database connection or test requirement for the standalone check.
- check reads the current working schema, queries and sqlc.yaml into a temporary directory, generates there, compares all generated files (including missing/extra), returns nonzero on missing/wrong tool, generation failure or drift, and removes its temp directory. No modification of working generated code. It does not prove database compatibility or correct permissions.
- generate uses normal sqlc generate in the working directory, preserving existing workflow. Review the diff, including new untracked and obsolete generated files. If obsolete generated files remain, remove only verified obsolete generator outputs before checking again. Do not use blanket git clean or overwrite unrelated work.
- The same pinned generator is required for local development and build/server. The existing Makefile build/server behavior of generating first is retained; this checkpoint does not add a second generator run to every startup.
- References: https://docs.sqlc.dev/en/latest/howto/generate.html ; https://docs.sqlc.dev/en/latest/howto/ci-cd.html . The isolated comparison is retained instead of a separate sqlc diff path to catch stale extra files using the established gate's method.

### Remaining execution gate

```sh
make sqlc
git status --short -- db/sqlc
git diff -- db/sqlc
make sqlc-check
```

Review every newly generated file and affected caller; add only approved generated output. Run SQL preflight on a restored staging database with psql -X -v ON_ERROR_STOP=1 -f docs/engineering/sql/workspace-migration-preflight.sql. Check schema version/dirty status and actual constraints. Do not execute against production by default. Resolve anomalies without silent data deletion. Subsequent build/DB integration and permission parity are separate gates. No schema or query changes in this checkpoint.

Environment blocker: the execution environment lacks sqlc and a working network path to GitHub for downloading the pinned tool. It has Go 1.23.2, not the repository's declared Go 1.27.1, and no PostgreSQL client or running database available. Regeneration and preflight therefore remain unexecuted; no generated code was fabricated. WS-14a is partially implemented, not accepted. WS-03/04 and domain migration remain blocked on actual generator output, database preflight, and the ownership/permission contract.

## DBF-05/07/08 — invitation and grant contract hardening (baseline 5189962)

Observed: existing sessionTx takes the actor email advisory lock and workspace handlers take the workspace row lock. PutWorkspaceInvitation locks the invitee user row against account deletion; acceptance rechecks under the workspace lock. No new transaction manager. The list/lookup queries previously admitted invitation rows based mainly on expiry; they did not all filter invalid role, personal ownership, existing membership, or unverified target. The grant issue/read SQL previously relied on the service for some membership checks.

Source change: query names and annotations retained. PutWorkspaceInvitation now checks eligible verified nonmember, team ownership and editor/viewer role before creating/updating. Owner and recipient list and invitation lookup agree on eligibility; direct access to ineligible rows returns no row. RemoveMyInvitation checks expiry again on consumption, so the existing transaction rolls back an acceptance that expires before consumption. GetWorkspaceRole only recognizes valid team member roles (canonical owner unchanged). IssueWorkspaceGrant and GetActiveWorkspaceGrantDeadline independently enforce current team and valid role/ownership. Revoked terminal markers, 12h TTL, no reissue and session authority unchanged. No new API, schema, dependency or expanded role. Invalid legacy invitations are excluded, not silently deleted; owner can still revoke by known ID through existing permission guard. Duplicate physical invitation pairs remain a data-quality issue; the existing count guard rejects updates affecting multiple rows. Preflight includes active ineligible invitation count.

Added disposable integration-gate helper using generated query methods with rollback of fixture rows, covering rejected personal/owner/invalid-role invitations, update of valid invitation, filtered list and lookup, acceptance and expiry recheck. It exercises query contract, not HTTP or concurrent deletion. Not executed. SQLC generation remains mandatory; checked-in output intentionally unchanged. No claim of actual runtime deployment or PASS. Further DBF-08/09: analyze cross-account lock ordering (email lock -> workspace -> invitee user row, deletion holds own identity/user row), race between invitation acceptance/expiry/deletion, concurrent transfer/leave/revoke, maintenance and query plans. Do not assume deadlock freedom; no blind retry of sensitive mutations. WS-02/03/04 migration stays open until generator and staging data verification.

## DBF-09–12 — deletion integrity and current-schema operational gate (baseline 541b58c)

Evidence: migrations are now consolidated 000001..000023, one table per file. Old auth-gate steps assume legacy 9..23 historical constraints, retired migrations and a guarded MFA down migration that no longer exists. runtime_contract_test.go still asserted version >=32. Current schema has PKs but lacks many earlier identity uniqueness/FK/check constraints; do not report old checks as passing. In particular users email and OAuth subject uniqueness need explicit business/DB review before production; no broad constraint migration in this checkpoint.

Source changes:
- DeleteCanonicalUser adds final NOT EXISTS guards for any surviving workspace ownership or membership (including inconsistent legacy references). Existing handler must delete personal data first, checks team responsibility and holds identity/user row lock, and rolls back entire transaction if final affected count !=1. No automatic team cascade or silent repair. Invalid legacy reference may lead to existing generic failure; investigate preflight before repair.
- Clean per-user MFA verification budget when canonical identity is deleted, even if active credential is absent. Retain security events and account-deletion guard per existing retention rules.
- Existing disposable auth gate now rehearses empty current-schema up/down/up and verifies current migration state, then runs its existing Go/frontend/browser gates as applicable. Legacy data-preserving rollback tests are not executed against unrelated consolidated migrations; keep historical checks intact. This does NOT establish data-bearing upgrade/rollback safety. Schema unit assertion checks embedded paired contiguous files instead of obsolete 32 floor.
- Added rollback-only query fixture for deletion guard (team owner/member blocked, member removed then account deleted, orphan budget cleanup, team preserved). Not run. Existing invitation test remains.

Lock inventory: actor identity advisory lock -> session check -> workspace row -> target user row for invitation. Account deletion: own identity advisory lock -> own user row -> team responsibilities -> own personal workspace cleanup -> dependent rows -> identity delete. Transfer/removal/acceptance serialize on workspace row; account deletion conservatively refuses existing team responsibility. Invitation target user row lock prevents deletion/insert race when all writers follow contract. Maintenance locks expired rows in bounded batches using SKIP LOCKED. No global lock added; no automatic retries for sensitive actions. Need actual concurrent test with separate committed transactions and lock timeout/deadlock observations; not a proof of deadlock freedom. Final guard is defense in depth, not FK or standalone concurrent-writer protection.

DBF-10: inspected physical PK order. Candidate indexes, not applied: workspaces(owner_user_id,kind), workspace_memberships(user_id,workspace_id), workspace_invitations(user_id,expires_at), workspace_invitations(workspace_id,user_id), workspace_invitations(expires_at), workspace_session_grants(session_id). The existing composite PKs already cover leading workspace_id lookups; reverse lookup cannot assume same efficiency. Avoid adding all indexes without evidence (write/WAL/storage costs). docs/engineering/sql/workspace-query-plans.sql provides read-only estimated EXPLAIN for representative predicate shapes, not exact full endpoint plans nor latency. Run on staging with representative fixture IDs, then compare exact generated query EXPLAIN (ANALYZE, BUFFERS) for read-only statements and realistic cardinality. No migrations altered; choose compatible index migration strategy after data inventory and schema-version decision. No live DB access, generated bindings unchanged, build/test/SQL preflight not run. DBF-04 and actual domain migration remain blocked.

## Superseding authentication decision — BI

See [BROWSER_IDENTITY_ARCHITECTURE.md](BROWSER_IDENTITY_ARCHITECTURE.md). The earlier WS-01/07 account chooser assumed multiple retained active credentials, which is now rejected. Continue restores the single browser context, and workspace selection belongs to the confirmed identity's workspace UI. Team/personal domain, ownership and permission requirements remain; no multi-account per-tab auth or grant acquisition during startup. WS-02/03/04 migrations are still open.
