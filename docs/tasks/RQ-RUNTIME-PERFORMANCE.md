# RQ — Runtime correctness and frontend performance

Incident: GET /api/v1/me/profile returned 500 with SQLSTATE 42703; request log reported unmatched route. Local database schema has not been inspected. Migration 31 introduced profile fields required by generated GetUserProfile, and migration 32 extends workspaces. Never delete user data or force migration state to fix this incident.

## P0 — correctness
- [x] Source: derive schema target from embedded migration filenames; reject older, newer, dirty or missing migration state at startup; check readiness.
- [x] Source: correlate safe auth failures with request ID and identify undefined-column category.
- [x] Source: capture matched pattern at the actual ServeMux despite request copies.
- [x] Source: preserve session on unavailable verification after a 401; distinguish profile failure from session verification failure; clear stale restore error after successful retry.
- [x] Source: integration gate uses actual embedded migration target instead of historic 23.
- [ ] Runtime: stop old binary, back up, verify actual DSN/schema, apply missing migrations, verify clean target, restart, verify profile 200 (valid session) or 401 (invalid session).
- [ ] Runtime: check log pattern, request ID, readiness 503 after simulated schema mismatch in disposable DB.
- [ ] Runtime: 500/503/network after session check must not erase account selection or show an expired session. Explicit retry recovers.
- [ ] Run Go tests, sqlc parity and browser gate against isolated DB; check schema metadata separately from actual column drift.

## P1 — route loading and build
- [x] Source: canonical feature registry already uses shared lazy promises; use same loader for App and PublicProfile entry to share the preload promise.
- [x] Existing source: Vite prod build disables source maps and public directory; deploy dist only; per-route closure report.
- [ ] Measure production artifact closure and browser cold/warm waterfall for login, continue, account, profile, team routes; separate initial bytes, chunks, API calls and long tasks.
- [ ] Verify direct navigation and reload; back/forward; denied/expired session; failed chunk; previous release assets retained.
- [ ] Audit static App import graph, i18n resources and shared CSS; move route-specific ownership only if report proves material dependency reduction. No broad speculative prefetch.
- [ ] Inspect built dist for maps, env/credentials, source paths, tooling files; validate cache headers and API no-store, SPA fallback and missing asset 404.
- [ ] Design one authenticated bootstrap read only if measured duplicate session/profile reads justify an API contract change; preserve session identity, revocation and onboarding semantics.

## P2 — performance and release
- [ ] Record cold/warm browser samples, JS transfer and execution, LCP/INP/CLS, API latency p50/p95 and request counts. Establish baseline before choosing budgets; record device/network and repeat count.
- [ ] Measure PostgreSQL query plans with representative synthetic data; no speculative index, cache, queue or concurrency change.
- [ ] Add regression thresholds after baseline, reproducible build and atomic deployment/rollback; do not run Vite dev on public origin.
- [ ] Verify live Google/SMTP and staging headers separately; no claim of production readiness.

Source changes are not runtime verification. This work does not alter migrations, session expiry, cookie transport, or public API response contracts.
