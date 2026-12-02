# Frontend artifact workflow (source only)

From frontend: npm install --no-audit --no-fund; npm run build; npm run build:report -- login continue account profile; npm run build:report -- --locale=vi login profile. The report estimates static closures and excludes interaction chunks, real cache/network, API timings, execution and rendering. Check output, then use npm run preview for local browser review. Record cold/warm Network and Performance samples, not Vite development module counts.

The build now verifies only index.html and hashed assets are delivered; this is not an exhaustive secret scan. Never put secrets into client code or VITE_* variables.

Local release publisher (Linux/WSL, GNU mv, flock, Node): bash deploy/publish-frontend.sh frontend/dist /srv/bdspro/frontend release-001. It prepares a separate release, validates assets, merges existing hashed assets without overwriting mismatched content, then atomically switches current. Configure Caddy BDS_FRONTEND_DIR to /srv/bdspro/frontend/current. Rollback is a new publication of a previous release directory with a new release ID (keeps chunks needed by clients of the current release). No automatic deletion/pruning. Operator must size and define retention. This command is not a remote deploy. Current canonical database baseline is development-only; production deployment remains blocked.

Backend logs: python3 scripts/report-http-latency.py < backend.log. Quantiles are nearest rank, per matched route and method; 5xx counted separately. No raw URL, token or request body is included in report.

No build, SQLC generation, browser timing, Caddy validation, CI or production release executed in this change.
