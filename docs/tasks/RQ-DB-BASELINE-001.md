# RQ-DB-BASELINE-001 — Canonical development schema

## Source contract
One application PostgreSQL database/public schema. One CREATE TABLE / DROP TABLE pair per table. Only primary keys, identity columns, types, nullability and defaults. No FK, CHECK, secondary unique/index, view, trigger, stored function, ALTER or seed in the new baseline.

## Implemented
- 22 canonical pairs, filenames 000001–000022 (numeric versions 1–22). Historical 1–32, transitional 100001–100022 and 200001–200022 baselines remain in Git only. Historical numeric versions overlap the new sequence. Direct golang-migrate does not distinguish historical SQL by filename or contents; create a fresh development database, never force or adopt a prior database.
- Removed db/runtime entirely. make migrateup now installs only tables.
- SQLC reads db/migrations and db/query, not a compatibility schema.
- Session validity expressed as statement-local CTEs in every dependent SQL operation (same revocation, absolute/idle expiration, verified-user predicate).
- Audit writes are explicit, in the same transaction or data-modifying SQL statement as the user/session/OAuth/MFA/workspace mutation. Direct SQL mutations outside the application do not record audit events.
- Account, session, credential and workspace delete queries explicitly remove former cascade dependents, including maintenance deletion.
- Email/provider identities use the existing transaction advisory locks. Registration completion and onboarding reserve usernames under the same username lock. Session token issuance checks collision under its own hash lock. MFA activation reserves its generation. Lookups of ambiguous identities fail closed via scalar subqueries.
- MFA proof replacement uses delete/insert in one statement under the existing identity lock; invitation upsert uses update/insert under workspace lock and locks invitee against account deletion. Personal workspace creation guards existence under the owner identity lock.
- No secondary indexes are required by the new development schema. Primary-key-backed ON CONFLICT remains. Out-of-band writes are not supported; production DB integrity is explicitly deferred and APP_ENV=production refuses startup.
- Migration commands use golang-migrate directly. No wrapper scripts, custom fingerprint or filename validation script. Startup/readiness validate the embedded migration pairs (one up and down with matching names per positive numeric version), then require exactly one migration metadata row with the latest numeric version and dirty=false. The binary does not execute migrations. These checks cannot distinguish different schemas with the same version; do not edit applied migrations or reuse an old baseline database.

## Local handoff / blockers
- SQLC generation is required after checkout. This remote editing environment has no sqlc binary or repository clone; generated bindings are not hand-written. make build and make server now run sqlc first. If SQLC inference fails, fix the SQL source rather than hand-edit generated code.
- Stop the old backend and back up old data. Create a new empty development database, set DATABASE_URL to it, make migrateup, make migratev (expect 22), make sqlc, make build, make server. Do not force or drop an old DB.
- Existing CI/test scripts reference historical migrations and are outside this code-only phase; do not use them as evidence of acceptance.
- Not executed: SQLC, Go build, migration, database/browser runtime, performance measurement. Review all changes and run locally before relying on behavior. The absence of secondary constraints/indexes is a deliberate development trade-off, not a production recommendation.

## Backend query ownership
- Retention uses named SQLC operations with bounded primary-key selection and explicit session cleanup; the MFA offline rotation reads/writes use SQLC, leaving only the operational table lock in Go.
- Profile restore reads session, user and optional profile together in one SQL statement; does not select passwords or bearer tokens.

## Session identity resolution
Token-authenticated reads (GetActiveSession, GetSessionUser, GetSignInMethods and GetProfileSnapshot) now resolve a single session ID from the complete token namespace before applying the active-session predicate. A duplicate token with an expired or revoked row is still ambiguous and must not authorize access. ListActiveSessions uses a direct join instead of selecting session IDs and then reading the same table again. SQLC regeneration required; query plans and runtime have not been verified.

## Table ownership and integrity register (S07.02)

Logical relationships, not database foreign keys. Keep existing migrations immutable; do not treat the absence of constraints as a production guarantee.

| Table | Primary key | Data owner / lifecycle invariant |
|---|---|---|
| users | id | Canonical identity; normalized email and username uniqueness application-owned. |
| email_verifications | email | Registration proof; pending or completion receipt, bounded retention. |
| sessions | id | User session; unique token hash application-owned, absolute/idle/revoked state. |
| user_oauth_accounts | id | User/provider subject mapping; provider and email locks. |
| google_oauth_requests | state_hash | Browser-bound OAuth state; optional session hash, consume/expire. |
| user_profiles | user_id | user_id PK; optional profile, private by default, row existence indicates onboarding; no FK. DeleteAccountProfile; public query verified user and unique username lookup. |
| password_reset_links | user_id | user_id PK; one hashed reset link per user, sent/expires times; account credential change and deletion cleanup plus expiry purge. |
| reauthentication_proofs | session_id, purpose | (session_id,purpose) PK; one token hash per session/purpose; Issue/Consume check active session and cap deadline; delete on account change/session cleanup. |
| email_change_requests | session_id | session_id PK; old/new email plus link hash, statement-time sent_at and expiry; destination not reserved until final verified change; session/account cleanup. |
| pending_totp_enrollments | session_id | session_id PK; generation and encrypted envelope, created/expires; active session and generation guard; remove on credential change/session cleanup. |
| user_totp_credentials | user_id | user_id PK; generation, encrypted envelope, replay step, enabled time; generation uniqueness application-owned, DeleteUserTOTPCredential explicitly cleans dependents. |
| totp_recovery_codes | generation, code_hash | (generation,code_hash) PK; no user_id, tied to credential generation; hash-only storage, generation uniqueness critical; consumption/deletion explicit. |
| mfa_login_proofs | token_hash | token_hash PK; generation joins credential, browser and primary-method/transport binding; expiry purge; duplicate generation could make discovery ambiguous, query review pending. |
| mfa_verification_budgets | user_id | user_id PK; attempts and window end; independent reservation, expiry purge; credential deletion removes budget. |
| auth_rate_limits | bucket_hash | bucket_hash PK; attempts and window end; independent admission, expiry purge; no raw email or IP column. |
| workspaces | id | id identity PK; owner_user_id canonical owner, kind and display fields; one personal workspace enforced by application owner lock, no FK/CHECK. |
| workspace_memberships | workspace_id, user_id | (workspace_id,user_id) PK; editor/viewer only by app; owner must not be a member row. Workspace owner must derive from workspaces.owner_user_id, not role text. |
| workspace_invitations | id | id identity PK; workspace/user/role/expiry, no unique pair; application workspace and invitee locks, explicit dependent deletion. Stale generated binding uses removed unique pair; regenerate. |
| account_deletion_guards | identity_hash | identity_hash PK; expiry, short-lived Google re-admission guard, no user FK deliberately; expiry purge. |
| workspace_session_grants | workspace_id, session_id | (workspace_id,session_id) PK; deadline/revoked marker, no renewal; explicit workspace/session cleanup; revoked marker must survive eligible session. |
| security_events | id | id identity PK; user_id/event/time; deletion audit intentionally outlives user, 30-day provisional purge. Not an ordinary FK orphan. |
| notification_preferences | user_id, topic, channel | (user_id,topic,channel) PK; enabled flag; application allowlist and default catalog, explicit account deletion; no delivery configuration. |

**Integrity boundaries:** `security_events` and `account_deletion_guards` are intentionally retained after identity deletion; do not treat all rows with missing user IDs as corrupt or delete them automatically. Session-bound proofs and grants are explicitly removed with their parent session. Credential-generation rows are explicitly removed with credential deletion. The application does not authorize a membership row with role `owner`; ownership comes from the locked workspace row. Personal workspace access is owner-only; unknown workspace kinds are rejected.

**Outstanding production gates:** verify duplicates (email, username, provider mappings, token hash, credential generation, personal workspace, invitation pair), orphan dependents, enum/value domains and query plans on disposable data. Existing generated `db/sqlc/workspace.sql.go` still contains `ON CONFLICT(workspace_id,user_id)` in PutWorkspaceInvitation; current migration 18 only has id PK and query source uses lock + update/insert. Regenerate using canonical SQL, not hand editing. This register is source review, not a data audit or migration execution. No new database constraints, indexes or destructive cleanup applied.

## SQLC source/binding inventory (S07.03)

Canonical `sqlc.yaml`: PostgreSQL, schema `db/migrations`, queries `db/query`, Go package `db`, output `db/sqlc`, pgx/v5. Use sqlc v1.31.1 (the version in committed generated headers and the existing gate). `make sqlc`, `make build` and `make server` now reject a different generator version. No generator was executed in this environment.

| Observed mismatch | Source contract | Checked-in binding |
|---|---|---|
| maintenance.sql | 13 purge operations | File absent |
| mfa_key_lifecycle.sql | 4 key lifecycle operations | File absent |
| account_lifecycle.sql | LockUserForDeletion :one | Method absent |
| security_events.sql | RecordSecurityEvent :exec | Method absent |
| user_profiles.sql | GetProfileSnapshot :one | Method absent |
| workspace.sql | PutWorkspaceInvitation, DeleteWorkspace, DeleteConfirmedEmptyTeam :one | All three still :execrows |
| workspace.sql / mfa_login_proofs.sql | Replacement under application lock | Legacy ON CONFLICT on non-PK pair |
| sessions.sql | Resolve unique token across all sessions before validity | Legacy active-session view references and direct token lookup |
| user_oauth_accounts.sql / pending_totp_enrollments.sql / reauthentication_proofs.sql | Inline active-session predicates | Legacy active-session view references |
| models.go | 22 baseline tables | Extra ActiveSession model from retired view |

All 23 query sources inspected; 21 matching generated query files inspected for named operation/kind inventory, plus models.go. 125 source operations; 20 missing named bindings and 3 known annotation mismatches by static inspection. Matching names are not proof of SQL equivalence. Preserve generated files until reproducible regeneration; never hand-edit generated SQL or Go. SQLC generation, compiler type inference, Go build, and PostgreSQL execution remain blocked (sqlc absent, github.com binary download DNS failure, local Go 1.23.2 vs repository 1.27.1).

S07.03 source hardening: MFA proof discovery resolves generation through a scalar user lookup (duplicate generations fail closed with cardinality error rather than arbitrary first row); invitation acceptance only copies editor/viewer roles. Existing query names, arguments, result columns/annotation and migration history unchanged. These changes require regeneration before they take effect in a compiled application. Full integrity/performance and caller audit follows separately.


## Query access paths and index candidates (S07.05)

The 22-table baseline defines primary keys only. A PostgreSQL primary key already has a unique B-tree index. Keep all 44 applied migration blobs immutable. The following are candidates, NOT applied DDL or benchmark findings. Review duplicates and deployment requirements before approving unique indexes; do not repair duplicate records by choosing an arbitrary row.

| Priority | Table / candidate B-tree key | Source query or lifecycle | Existing coverage / trade-off |
|---|---|---|---|
| P0 | users (email) | GetUserByEmail | id PK cannot seek email; uniqueness candidate after normalized-email audit. |
| P0 | users (username) WHERE username IS NOT NULL | GetUserByUsername, GetPublicProfile | Nullable username; uniqueness candidate, preserve multiple NULLs. |
| P0 | sessions (token_hash) | GetSessionUser, GetActiveSession, GetSessionByToken, GetProfileSnapshot, GetSignInMethods | All retained tokens must be considered, including revoked/expired; do not use an active-only index as a uniqueness boundary. |
| P0 | user_oauth_accounts (provider, provider_user_id) | GetOAuthAccount | Canonical provider subject; uniqueness candidate. |
| P0 | user_oauth_accounts (user_id, provider) | GetUserOAuthAccount, GetSignInMethods, DeleteAccountOAuthMappings | User/provider uniqueness candidate and user-leading deletion path. |
| P0 | user_totp_credentials (generation) | GetMFALoginProof, ActivatePendingTOTPCredential | user_id PK cannot seek generation; uniqueness candidate after audit. |
| P1 | sessions (user_id) | ListActiveSessions, RevokeUserSessions, DeleteAccountSessions | Compare against (user_id, last_seen_at DESC, id DESC) WHERE revoked_at IS NULL for active listing only; not both by default. Sorting index adds activity-write cost. Full user_id index serves retained-row cleanup. |
| P1 | workspaces (owner_user_id, kind) | CreateWorkspace, ListUserWorkspaces, CountTeamResponsibilities, DeletePersonalWorkspaces | Optional partial unique owner_user_id WHERE kind='personal' is separate integrity decision. |
| P1 | workspace_memberships (user_id, workspace_id) | ListUserWorkspaces, CountTeamResponsibilities | Existing PK (workspace_id,user_id) already serves member lookup and workspace cleanup; reverse index candidate for user-leading lookup. |
| P1 | workspace_invitations (workspace_id, user_id) | PutWorkspaceInvitation, ListWorkspaceInvitations | Unique pair candidate after audit. Compare (user_id, expires_at) for ListMyInvitations and account deletion separately. |
| P1 | workspace_session_grants (session_id) | DeleteAccountSessions, PurgeSessions | Existing (workspace_id,session_id) PK covers team/session lookup and workspace cleanup, not efficient session-only search. |
| P1 | mfa_login_proofs (generation, browser_hash) | PutMFALoginProof, DeleteUserMFALoginProofs | token_hash PK already covers token lookup; unique pair only after lifecycle review. |
| P1 | security_events (user_id, occurred_at DESC, id DESC) | GetOwnSecurityHistory | Match equality + order/limit; compare event insertion overhead. |
| P2 | expires_at / window_ends_at / occurred_at as applicable | Purge* in maintenance.sql | Measure retention backlog and write cost; prioritize large tables, not one index per field. Session purge OR predicates need separate plan evaluation. |

Already covered by existing PKs: email_verifications.email; google_oauth_requests.state_hash; user_profiles.user_id; password_reset_links.user_id; reauthentication_proofs(session_id,purpose); email_change_requests.session_id; pending_totp_enrollments.session_id; totp_recovery_codes(generation,code_hash); auth_rate_limits.bucket_hash; mfa_verification_budgets.user_id; notification_preferences(user_id,topic,channel); workspace_memberships(workspace_id,user_id); workspace_session_grants(workspace_id,session_id). Do not add redundant indexes for these exact lookups. No index on a moving time predicate such as expires_at > now(); index predicates must use immutable expressions. B-tree is the starting point; no GIN/BRIN/hash without workload evidence.

### Reproducible plan comparison (disposable PostgreSQL 17 only)

1. Create a new disposable schema/database with migrations 1–22; use synthetic data at representative sizes (e.g. 1k/10k/100k users, varying session and workspace membership distributions), never production tokens or credentials. Record PostgreSQL version, row counts and indexes; ANALYZE after loading.
2. Capture baseline and candidate plans with the same data, representative existing/missing IDs and identical parameters. Use EXPLAIN (ANALYZE, BUFFERS, TIMING OFF) for read statements. Example below uses synthetic user ID 1 and the current canonical ListUserWorkspaces access paths (projection omitted only for the diagnostic; compare full named query as well).
```sql
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)
SELECT id FROM workspaces
WHERE owner_user_id = 1 AND kind IN ('personal','team')
UNION ALL
SELECT w.id FROM workspace_memberships m
JOIN workspaces w ON w.id = m.workspace_id
WHERE m.user_id = 1 AND w.owner_user_id <> 1
  AND w.kind = 'team' AND m.role IN ('editor','viewer');
```
3. Test one candidate at a time only on the disposable DB; e.g. CREATE INDEX review_memberships_user ON workspace_memberships(user_id,workspace_id). ANALYZE, repeat the baseline queries, then DROP INDEX review_memberships_user before comparing the next alternative. Do not execute this DDL against a retained or production database.
4. Record actual rows/loops, shared hit/read blocks, planning/execution time, sort method, index size and mutation cost on synthetic writes. EXPLAIN ANALYZE executes writes; do not run mutation plans on real data. Compare repeated warm/cold runs without forcing enable_seqscan off. Small-table sequential scans can be optimal. Require matching valid-data result sets and explicitly verify corrupted-data rejection before accepting any query rewrite.
5. Promote only measured useful indexes by a separately approved additive migration strategy; no historical rewrite. Full generated parity, PostgreSQL execution and benchmarks remain blocked in current environment.

Sources: PostgreSQL 17 documentation: https://www.postgresql.org/docs/17/indexes-multicolumn.html ; https://www.postgresql.org/docs/17/indexes-partial.html ; https://www.postgresql.org/docs/17/indexes-unique.html ; https://www.postgresql.org/docs/17/sql-explain.html ; https://www.postgresql.org/docs/17/sql-createindex.html .

S07.05 source change: ListUserWorkspaces uses disjoint owner and team-member branches with UNION ALL, preserving ordered JSON response and single query; ListWorkspaceMembers excludes invalid member roles, duplicated owner membership and personal workspace member rows. These improve consistency with locked Go authorization, not a claim of faster measured query plans. Account export remains a separate data inventory contract, not an authorization list.
