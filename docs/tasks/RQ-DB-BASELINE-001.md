# RQ-DB-BASELINE-001 — Canonical development schema

## Decision
One PostgreSQL database/public schema; one complete CREATE TABLE and one DROP TABLE per table. Preserve business fields, defaults, nullability and existing key types. No ALTER, FK, CHECK, secondary indexes, functions, triggers, data manipulation or multi-table DDL in table migration files. Primary keys are allowed. Historical baseline is retained at Git commit 445f73288880358ea2e7fa2e42634cb76bd07b5f.

## Implemented source
- 32 historical versions replaced by 22 canonical pairs, versions 100001–100022. The disjoint range is intentional; never force old metadata to this range. Retired password_resets is not recreated.
- Email verification email and OAuth state_hash use natural primary keys; remaining primary keys and column order preserved for SQLC compatibility.
- No foreign keys or CHECK constraints in the new schema; no secondary indexes in table migrations.
- Makefile migration preflight refuses legacy, dirty and nonempty unversioned databases. Full migration installs required runtime objects atomically after all tables exist. Down explicitly detaches runtime objects and requires ALLOW_SCHEMA_DOWN=yes.
- Startup/readiness require matching migration version and installed runtime objects.
- SQLC reads canonical migrations plus the existing session-validity view. Regenerate locally; generated code was not regenerated in this environment.

## Explicit transitional exceptions / remaining requirements
- Existing identity lookup, concurrent uniqueness and ON CONFLICT still require eleven unique indexes in db/runtime/identity.sql. Do not drop them from a running IAM until replacement concurrency/queries are designed. These are deliberately outside the canonical table declarations, but mean the running database is not strictly PK-only.
- Existing active_sessions view and audit function/triggers are retained outside table migrations; cleanup triggers replace former ON DELETE CASCADE behavior. No FK is installed. Raw SQL and concurrent cross-identity deletion do not have the same protection as FK RESTRICT; this baseline is development-only and not a production integrity guarantee.
- Remaining work: explicit application-owned delete/cleanup and transactional event recording; replace view-dependent queries if desired; reassess uniqueness invariants rather than adding SELECT-then-INSERT races; audit all removed CHECK invariants; establish production constraints and indexes before deployment.
- Old CI/integration scripts reference historical migration numbers and are deliberately not updated in this code-only phase. Do not run the historical gate on the new baseline until migrated.
- No live DB, migration, SQLC, Go build, CI or browser tests were run. Acceptance remains pending.

## Local handoff (no implicit data deletion)
1. Stop old backend and back up existing database. Keep it unchanged, including dirty metadata if present.
2. Create a new empty local database (e.g. bdspro_dev) and change only the database name in local DATABASE_URL. The application uses one DB at a time.
3. Install psql client if missing; make schema-check; make migrateup; make migratev (expect 100022).
4. make sqlc; make build; make server. The existing session cookies belong to the old database; use a fresh browser session.
5. To destroy the new disposable schema explicitly: make migratedown ALLOW_SCHEMA_DOWN=yes. Never run this against retained data.

## Baseline fingerprint and table-only review
- `make migrateup-tables` creates only table pairs in a fresh database; it deliberately does not attach the runtime compatibility adapter. The backend refuses that incomplete runtime.
- `make migrateup` attaches the adapter. Both commands fingerprint applied up files (name + exact SQL bytes) into a comment on the tool-owned schema_migrations table; no application metadata table is added.
- Existing applied file changes are refused by both Makefile workflow and backend even when the version number is unchanged. Appending a new pair is allowed when the previous prefix matches. To edit existing CREATE files, create a fresh disposable database and point DATABASE_URL at it; never silently adopt or drop an existing database.
- The fingerprint is evidence of the migration wrapper's source version, not a complete physical schema drift detector. Out-of-band DDL remains an operator responsibility.
- The HTTP binary explicitly refuses APP_ENV=production until production integrity is reinstated. Local/development only.
