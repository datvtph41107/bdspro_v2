# M04.8 — Authentication integration gate
Status: IMPLEMENTED TEST HARNESS / BLOCKED ON EXECUTION. Base 1ee5650ee1240399eab7f4c9b96f345a2350f091. No product feature, schema or production approval in this increment.

## Run
From a clean tracked checkout of this commit: `bash scripts/auth-gate.sh`. Requires Docker (PostgreSQL 17 image), Go matching go.mod, sqlc, migrate, Node >=22.12, npm and network/cache for missing dependencies. It archives HEAD into a temporary directory, regenerates actual sqlc bindings there, builds/vets Go, installs/builds/tests frontend, creates a new isolated PostgreSQL container on a random loopback port, upgrades schema incrementally and runs existing SQL assertions, rolls down all 13 versions and up again, then runs Go tests against the disposable lab. Does not load .env, read real OAuth/SMTP credentials, modify existing bdspro database, or overwrite tracked files. Temporary container/directory removed on exit. Raw migration failure output withheld to avoid credential disclosure; reproduce failures separately in a lab. npm has no committed lockfile at base; this is not a bit-for-bit dependency reproducibility guarantee.

## Evidence and scope
- Route entry: main.go newRouter; identity: user.go register/verify/login, google.go loginGoogle/linkGoogle; validity: db/query/sessions.sql + migration 10 active_sessions; mutation: session.go sessionTx; credentials: account_security.go, password_recovery.go, email_change.go, sign_in_methods.go. Provider lock precedes email; email change takes sorted email locks. Tests use actual router and PostgreSQL, no mocked database. Concurrent verify is exercised by two goroutines. Direct local Google handlers bypass provider exchange deliberately.
- SQL assertions in prior tasks are predicate exercises, not proof actual Go handlers call generated SQL correctly. The new gate checks actual SQLC generation/build before HTTP tests. Lab fixtures intentionally fail SMTP and replace undelivered OTP MACs / seed reset-link hash. Test asserts transaction behavior after SMTP failure, not email delivery. No live Google code/state/PKCE/consent or real mailbox tested.
- HTTP test covers registration failure then verification, replay/concurrent verify, duplicate email, session ownership and revoke, password proof binding/change with other session retained, email update and old session revocation, Google-first password setup/reset replay, unlink/relink with stable user ID, independent account and idle expiry. Does not cover every permutation, all races or external integrations.
- Unit test exercises token format and OTP HMAC domain separation. Existing browser-storage tests run; React build is not browser integration.
- Main HEAD af2dc6390612492b6599905cf6b8b5df2eb3e670 still describes HTTP-first initial scope. Canonical decisions and TODO/HANDOFF conflict with dev implementation. This note records observed scope, not a silent rewrite of accepted research requirements. Main remains unchanged; reconcile policy and workflow separately before promotion.
- Environment inspected: Go 1.23.2, Node 22.16.0, npm 10.9.2; sqlc, migrate, PostgreSQL and Docker absent; terminal GitHub DNS failed. Repository requires Go 1.27.1. No Go build, SQLC, SQL, React or new integration PASS claimed from this environment.
 
## Remaining gates
| Gate | Required evidence |
|---|---|
| G1 | actual sqlc generation and Go build/vet/test PASS |
| G2 | migrations 1–13 up/down/up + assertions on disposable DB |
| G3 | HTTP integration PASS including concurrent verify |
| G4 | npm test/build PASS and real browser tab/account lifecycle |
| G5 | real Mailpit delivery, cooldown/expiry/retry; actual Google signup/login/link/callback expiry; no production credentials |
| G6 | concurrency scenarios not yet automated: reset vs login/change, email vs Google/unlink, proof expiry/replay across sessions; rollback with retained/revoked fixtures |
| G7 | reconcile main canonical requirements and decisions; confirm cookie/CSRF, rate limiting, retention, readiness and deployment before public release |

M05 remains blocked until G1–G5 and relevant G6 evidence are available and reviewed. Public exposure remains a separate release decision. Do not mark a skipped test as PASS. No main mutation.

## Follow-up — partial evidence and retained-data rollback
Base 8d2496fe6b0a46dad5c27c074ba20aeb57543f2e. Runtime blockers rechecked: Go 1.23.2, Node 22.16.0; docker, psql/postgres, sqlc and migrate not installed, terminal GitHub DNS unresolved. No change to toolchain or production code.
- Ran existing session-store unit tests under Node 22.16.0 from exact blob content (session-store.js c8767079327f06ad90113cc122f34a070c480329; session-store.test.js 35f7429a79ac38aff5e464b3b83d55565b1958cd). Result: 4 pass, 0 fail, 0 skipped, duration_ms 85.869323. This is simulated storage only.
- New opt-in `bash scripts/auth-gate.sh --frontend-unit` runs that subset from archived HEAD without Docker/npm install; explicitly reports remaining gates NOT RUN. Default full mode retains all mandatory checks.
- Added three retained-data rollback checks at schema 13 -> 9 -> 13. Four synthetic sessions: active control, revoked, idle-expired and absolute-expired. Check exact active control and row count using legacy expires_at at v9 and active_sessions after v13 restoration. Full rollback afterwards removes committed fixtures before HTTP test. The v10 down migration discards IDs/metadata/revocation reasons; test asserts credential validity, not restoration of those values. SQL checks are NOT RUN. The prior full rollback only exercised an empty application dataset; it did not prove invalid credentials cannot revive.
- No new schema, API or product policy. M05 remains blocked pending real runtime and provider/browser evidence.

## Follow-up — hosted CI candidate
Base 5a437fea4e0b303977b89e61041431eec9f4c746. GitHub workflow added only on dev, because local execution environment lacks Docker, SQLC, migrate and Go toolchain. No change to runtime source, migrations, main canonical docs or release status.
- Workflow .github/workflows/auth-gate.yml runs existing script on push to dev for relevant source/config changes, not on schedule, PR from fork, or main. Ubuntu 24.04 hosted runner, 20-minute job limit, cancels older runs, contents read-only, checkout without persisted credentials, no secret inputs, no deployment. This can consume repository Actions minutes. Go follows go.mod, Node 22.16.0, SQLC v1.31.1, migrate v4.20.1 with PostgreSQL driver. Action revisions pinned to verified release commit SHAs; tool module versions pinned. Image postgres:17 and frontend dependencies remain non-content-pinned as in original gate.
- References: https://docs.github.com/en/actions/tutorials/build-and-test-code/go ; https://docs.sqlc.dev/en/latest/howto/ci-cd.html ; https://github.com/golang-migrate/migrate/blob/master/cmd/migrate/README.md .
- CI evidence must refer to exact head SHA and successful integration job; an absent run, queued run, canceled run, tool install failure, or skipped test does not qualify. External Google/SMTP/browser checks remain pending even after CI success. If GitHub Actions is disabled or workflow updates are prohibited, use local gate; do not alter main or repository permissions to bypass restrictions. No approval of canonical workflow divergence or public release.

## CI failure 1 — SQLC name resolution
Run https://github.com/datvtph41107/bdspro_v2/actions/runs/46597023957 at c0c34d086ea84e79ded642a00fc3bd966ed894d1, job 142468563393: setup and pinned tool installation succeeded, then sqlc generate failed (exit 1). Eight diagnostics:
- reauthentication_proofs.sql 6:7 id, 14:7 token_hash
- sessions.sql 11:73 token_hash, 17:74 user_id, 22:7 id, 27:7 user_id, 32:7 user_id, 37:7 id
All reported "column reference ... is ambiguous". Go build, frontend, database and HTTP gate were not reached. This is generator evidence, not a claim that PostgreSQL would reject the original statements.
Correction: qualify outer and subquery columns with explicit table aliases; use typed named parameters for active-view token/user filters. Preserve active_sessions predicates, ownership, expiration and write throttling. No migration or API change. Existing provisional bindings intentionally untouched; the gate regenerates real bindings before compilation, and checked-in generated output must be reconciled after successful generation. Next run must prove the fix; no PASS assumed.

## CI failure 2 — generated boolean type
Run https://github.com/datvtph41107/bdspro_v2/actions/runs/46597547218 at ec67d537b5080c4fb1ed30c33059ae9dd8f14ac8, job 142470334199. SQLC generation succeeded (no name-resolution diagnostics; Go build reached). Go build failed in sign_in_methods.go:33:45 and :35:22 because generated GetSignInMethodsRow.HasPassword is interface{}, not bool. Frontend/database/integration steps not reached.
Correction: explicitly cast (u.password_hash IS NOT NULL)::boolean in GetSignInMethods to express the non-null boolean contract at the SQL source. No dynamic Go type assertion, no handler or policy change, no manual edits to generated bindings. Verify generated type and build on next CI. Checked-in provisional bindings still need reconciliation with actual generator output. All remaining runtime gates stay open.

## CI failure 3 — retained-session rollback
Run https://github.com/datvtph41107/bdspro_v2/actions/runs/46598360695 at 557c34e5e997847947f00bd1fd4be4411f244fc2, job 142473037411. Observed PASS: sqlc generate, go build, go vet, frontend storage tests 4/4, Vite production build (27 modules), incremental migrations 1–13, identity/session/reauthentication/email-change/sign-in SQL assertions, retained-session seed baseline. Failure: migration down 4; raw error was withheld, so exact failing statement/SQLSTATE is not yet observed. HTTP tests and full rollback not reached.
- Source inspection identifies a concrete independent defect in migration 10 down: clamping expires_at to revoked_at while sessions_idle_limit still requires idle_expires_at <= expires_at. The revoked fixture has revoked_at in the past and idle_expires_at in the future, so this UPDATE would violate that CHECK. The candidate correction drops the v10-only check before the clamp, inside the same transaction, retaining the security clamp and all row data. This is a narrow correction to a historical DOWN file, explicitly disclosed: UP files, schema version, API and runtime policies unchanged. A dirty existing database must be inspected separately, never blindly forced. No production rollback authorized.
- Gate now runs downgrade one version at a time and emits sanitized disposable-lab migration diagnostics plus schema version/dirty state. Only random lab credentials and synthetic data are in scope; raw log withheld if redaction fails. No relaxed assertions, no skipping failed downgrade. Next CI must confirm actual failure resolution.
- Actual generated bindings are still not committed; do not equate successful archived build with current checked-in generated files. External OAuth, SMTP and browser evidence still pending.
