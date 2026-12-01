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
