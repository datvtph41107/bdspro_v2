# Frontend artifact workflow (source only)

From frontend: npm install --no-audit --no-fund; npm run build; npm run build:report -- login continue account profile; npm run build:report -- --locale=vi login profile. The report estimates static closures and excludes interaction chunks, real cache/network, API timings, execution and rendering. Check output, then use npm run preview for local browser review. Record cold/warm Network and Performance samples, not Vite development module counts.

The build now verifies only index.html and hashed assets are delivered; this is not an exhaustive secret scan. Never put secrets into client code or VITE_* variables.

Local release publisher: use a new dedicated empty release root on Linux/WSL. `bash deploy/publish-frontend.sh frontend/dist /srv/bdspro/frontend release-001`. Original build artifacts are stored separately from served snapshots, so old assets no longer accumulate forever. `current` switches atomically only after validation. Caddy BDS_FRONTEND_DIR points to `/srv/bdspro/frontend/current`. Rollback publishes an original build with a new ID: `bash deploy/publish-frontend.sh --rollback /srv/bdspro/frontend release-001 rollback-002`. Explicit prune: `bash deploy/publish-frontend.sh --prune /srv/bdspro/frontend`. Defaults retain at least 5 releases and all releases younger than 7 days (override BDS_FRONTEND_KEEP_RELEASES and BDS_FRONTEND_RETAIN_DAYS). The active release is always retained. A client older than retention may need explicit reload; no mutation is replayed. Prune is manual, not automatic; back up before using. Existing legacy release roots are refused, not migrated or deleted. No remote deployment; production remains blocked by database integrity policy.

Backend logs: python3 scripts/report-http-latency.py < backend.log. Quantiles are nearest rank, per matched route and method; 5xx counted separately. No raw URL, token or request body is included in report.

No build, SQLC generation, browser timing, Caddy validation, CI or production release executed in this change.

## Incremental route artifact inventory
Use `npm run build:report -- --from=login continue account profile` to compare new artifact bytes relative to the login closure, or `--from=account profile sessions` for workspace navigation. The difference is a set of files, assuming baseline files already loaded; it excludes actual cache/network and React work. Locale can be selected using `--locale=vi`.

The repository has no lockfile at this checkpoint. Generate it with `npm install --package-lock-only --ignore-scripts` in frontend when the npm registry is reachable, review and commit it, then use `npm ci`. Do not fabricate a lockfile or claim reproducibility before that step.
