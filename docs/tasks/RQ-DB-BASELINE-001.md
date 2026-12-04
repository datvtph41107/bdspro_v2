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
