#!/usr/bin/env bash
# Isolated, fail-closed integration gate. Never reads the working .env.
set -euo pipefail
umask 077
root=$(git rev-parse --show-toplevel)
cd "$root"
git diff --quiet && git diff --cached --quiet || { echo "Commit or preserve tracked changes before testing HEAD." >&2; exit 1; }
mode=${1:-full}
if [[ $# -gt 1 || ( "$mode" != full && "$mode" != --frontend-unit && "$mode" != --browser ) ]]; then
    echo "Usage: bash scripts/auth-gate.sh [full|--frontend-unit|--browser]" >&2
    exit 2
fi
tools=(git tar node)
if [[ "$mode" != --frontend-unit ]]; then tools+=(docker go sqlc migrate npm openssl); fi
for tool in "${tools[@]}"; do
    command -v "$tool" >/dev/null || { echo "BLOCKED: missing $tool" >&2; exit 1; }
done
if [[ "$mode" != --frontend-unit ]]; then docker info >/dev/null; fi
sha=$(git rev-parse HEAD)
lab=$(mktemp -d)
cid=
cleanup() {
    if [[ -n "$cid" ]]; then docker rm -f "$cid" >/dev/null 2>&1 || true; fi
    rm -rf -- "$lab"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
printf 'AUTH GATE HEAD %s\n' "$sha"
git archive "$sha" | tar -x -C "$lab"
cd "$lab"
unset MAIL_TEST_TO BDS_AUTH_GATE_URL BDS_AUTH_GATE BDS_BROWSER_GATE
if [[ "$mode" == --frontend-unit ]]; then
    node --version
    (cd frontend && node --test src/*.test.js)
    echo "PASS: frontend unit tests for $sha"
    echo "NOT RUN: SQLC, Go, database, React build, browser and external integrations."
    exit 0
fi
go version
sqlc version
migrate -version
node --version
npm --version
echo "== SQLC generation and Go compilation =="
if [[ "$(sqlc version)" != v1.31.1 ]]; then
    echo "BLOCKED: expected sqlc v1.31.1 for reproducible bindings" >&2
    exit 1
fi
# Regenerate into an empty output directory inside the archived snapshot.
# Comparing directories catches changed, missing and stale extra files.
mv db/sqlc "$lab/sqlc-committed"
sqlc generate
if ! diff -qr "$lab/sqlc-committed" db/sqlc; then
    echo "FAIL: committed SQLC bindings differ from generator output; run sqlc generate with v1.31.1 and review the diff" >&2
    exit 1
fi
rm -rf -- "$lab/sqlc-committed"
echo "PASS: committed SQLC bindings match clean generator output"
go build ./...
go vet ./...
echo "== Frontend =="
(cd frontend && npm install --no-audit --no-fund && npm test && npm run build)
echo "== Disposable PostgreSQL 17 =="
pw=$(openssl rand -hex 24)
cid=$(docker run --detach --rm --publish 127.0.0.1::5432 \
    -e POSTGRES_PASSWORD="$pw" -e POSTGRES_DB=bdspro_auth_gate postgres:17)
for ((i=0;i<60;i++)); do
    if docker exec "$cid" pg_isready -h 127.0.0.1 -U postgres -d bdspro_auth_gate >/dev/null 2>&1; then break; fi
    sleep 1
done
docker exec "$cid" pg_isready -h 127.0.0.1 -U postgres -d bdspro_auth_gate >/dev/null
port=$(docker port "$cid" 5432/tcp)
case "$port" in 127.0.0.1:*) ;; *) echo "Unexpected database binding" >&2; exit 1;; esac
export BDS_AUTH_GATE_URL="postgres://postgres:$pw@$port/bdspro_auth_gate?sslmode=disable"
unset pw
# The lab uses only synthetic data and a random disposable hex password.
# Redact the password and PostgreSQL URLs before emitting diagnostics.
migration() {
    echo "RUN: migration $*"
    if ! migrate -path db/migrations -database "$BDS_AUTH_GATE_URL" "$@" >"$lab/migrate.log" 2>&1; then
        echo "FAIL: migration $*" >&2
        node -e '
          const fs = require("node:fs");
          const dsn = process.env.BDS_AUTH_GATE_URL;
          const password = new URL(dsn).password;
          if (!/^[a-f0-9]{48}$/.test(password)) process.exit(1);
          const log = fs.readFileSync(process.argv[1], "utf8");
          process.stderr.write(log.replaceAll(password, "[redacted]").replace(/postgres(?:ql)?:\/\/[^\s"\x27]+/gi, "[redacted database URL]"));
        ' "$lab/migrate.log" || echo "Diagnostic redaction failed; raw log withheld." >&2
        docker exec "$cid" psql -X -U postgres -d bdspro_auth_gate -v ON_ERROR_STOP=1 \
            -c "SELECT version, dirty FROM schema_migrations;" >&2 || true
        return 1
    fi
    echo "PASS: migration $*"
}
check() {
    docker exec -i "$cid" psql -X -U postgres -d bdspro_auth_gate -v ON_ERROR_STOP=1 < "db/checks/$1.sql"
}
migration up 8
check identity_preflight
migration up 1
check identity_constraints
check session_preflight
migration up 1
check session_constraints
migration up 1
check reauthentication_constraints
migration up 1
check email_change_constraints
migration up 1
check sign_in_methods
echo "== Rehearse session rollback with retained data (13 -> 9 -> 13) =="
check session_rollback_seed
# Isolate the failing version rather than reporting only a batch error.
for version in 13 12 11 10; do
    echo "Downgrading schema version $version"
    migration down 1
done
check session_rollback_legacy
migration up 4
check session_rollback_restored
migration up 2
check session_policy_rollback_seed
migration down 1
check session_policy_rollback_legacy
migration up 1
check session_policy_rollback_restored
migration up 1
check username_constraints
migration up 1
check google_first_association
migration up 1
check email_change_link_constraints
migration down 1
check email_change_constraints
migration up 1
check email_change_link_constraints
check recovery_retirement_seed
migration up 1
check recovery_retirement_removed
check recovery_retirement_preserved
migration down 1
check recovery_retirement_restored
check recovery_retirement_preserved
migration up 1
check recovery_retirement_removed
check recovery_retirement_preserved
migration up 1
check mfa_pending_empty
check mfa_pending_seed
migration down 1
check recovery_retirement_preserved
migration up 1
check mfa_pending_empty
check recovery_retirement_preserved
migration up 1
check mfa_active_empty
check mfa_active_rollback_seed
# Rehearse the actual guarded down SQL directly, outside migrate, so an
# expected refusal does not dirty the lab's schema_migrations metadata.
if docker exec -i "$cid" psql -X -U postgres -d bdspro_auth_gate -v ON_ERROR_STOP=1 < db/migrations/000021_create_user_totp_credentials.down.sql >"$lab/mfa-downgrade.log" 2>&1; then
    echo "FAIL: active MFA downgrade unexpectedly succeeded" >&2
    exit 1
fi
grep -Fq 'MFA downgrade refused: active credentials exist' "$lab/mfa-downgrade.log"
check mfa_active_rollback_preserved
migration down 1
check recovery_retirement_preserved
migration up 1
check mfa_active_empty
check recovery_retirement_preserved
migration up 1
check mfa_recovery_empty
check mfa_recovery_rollback_seed
if docker exec -i "$cid" psql -X -U postgres -d bdspro_auth_gate -v ON_ERROR_STOP=1 < db/migrations/000022_create_totp_recovery_codes.down.sql >"$lab/mfa-recovery-downgrade.log" 2>&1; then
    echo "FAIL: active MFA recovery downgrade unexpectedly succeeded" >&2
    exit 1
fi
grep -Fq 'MFA recovery downgrade refused: active credentials exist' "$lab/mfa-recovery-downgrade.log"
check mfa_recovery_rollback_preserved
migration down 1
check recovery_retirement_preserved
migration up 1
check mfa_recovery_empty
check recovery_retirement_preserved
migration up 1
check mfa_login_empty
check mfa_recovery_rollback_seed
check mfa_login_rollback_seed
if docker exec -i "$cid" psql -X -U postgres -d bdspro_auth_gate -v ON_ERROR_STOP=1 < db/migrations/000023_create_mfa_login_proofs_and_budgets.down.sql >"$lab/mfa-login-downgrade.log" 2>&1; then
    echo "FAIL: active MFA login downgrade unexpectedly succeeded" >&2
    exit 1
fi
grep -Fq 'MFA login downgrade refused: active credentials exist' "$lab/mfa-login-downgrade.log"
check mfa_login_rollback_preserved
check mfa_recovery_rollback_preserved
check mfa_login_empty
migration down 1
check recovery_retirement_preserved
migration up 1
check mfa_login_empty
check recovery_retirement_preserved
# Remove all lab data via a full schema rollback before HTTP tests.
echo "== Rehearse legacy IAM rollback through schema 23 on disposable lab =="
migration down 23
migration up 23
check identity_constraints
check session_constraints
check reauthentication_constraints
check email_change_link_constraints
check sign_in_methods
check username_constraints
check google_first_association
check recovery_retirement_removed
check mfa_pending_empty
check mfa_active_empty
check mfa_recovery_empty
check mfa_login_empty
# The preceding rehearsal intentionally targets the legacy IAM checkpoint.
# All current migrations must be present before HTTP/browser tests. Never
# infer the latest schema from a historical, hard-coded migration count.
migration_files=(db/migrations/*.up.sql)
latest_file=${migration_files[${#migration_files[@]}-1]##*/}
latest_version=$((10#${latest_file%%_*}))
echo "== Upgrade disposable database to current schema version $latest_version =="
migration up
schema_state=$(docker exec "$cid" psql -X -U postgres -d bdspro_auth_gate -v ON_ERROR_STOP=1 -At -c "SELECT version::text || ':' || dirty::text FROM schema_migrations")
[[ "$schema_state" == "$latest_version:false" ]] || { echo "FAIL: expected clean schema $latest_version, got $schema_state" >&2; exit 1; }
echo "PASS: HTTP/browser database at clean current schema $latest_version"
docker exec "$cid" psql -X -U postgres -d bdspro_auth_gate -v ON_ERROR_STOP=1 \
    -c "CREATE TABLE auth_gate_marker (marker text PRIMARY KEY); INSERT INTO auth_gate_marker VALUES ('disposable-auth-gate-v1');" >/dev/null
export BDS_AUTH_GATE=1
echo "== HTTP integration with real PostgreSQL and generated SQLC =="
go test -count=1 -v ./...
if [[ "$mode" == --browser ]]; then
    echo "== Chromium browser acceptance (test-only tooling) =="
    (
        cd frontend
        npm install --no-save --package-lock=false --no-audit --no-fund playwright@1.65.1
        if [[ "${BDS_BROWSER_INSTALL_DEPS:-}" == 1 ]]; then
            npx --no-install playwright install --with-deps --only-shell chromium
        else
            npx --no-install playwright install --only-shell chromium
        fi
    )
    BDS_BROWSER_GATE=1 go test -count=1 -v -timeout 5m -run '^TestBrowserAuthGate$' .
fi
# Optional CI handoff of the exact bindings used by this successful gate.
# Only generated Go files are exported; no configuration or lab data.
if [[ -n "${BDS_AUTH_GATE_EXPORT_DIR:-}" ]]; then
    export_dir="$BDS_AUTH_GATE_EXPORT_DIR"
    [[ "$export_dir" = /* ]] || { echo "Export directory must be absolute" >&2; exit 1; }
    mkdir -- "$export_dir"
    mkdir -- "$export_dir/sqlc"
    for file in db/sqlc/*.go; do
        grep -Fq 'Code generated by sqlc. DO NOT EDIT.' "$file" || {
            echo "Refusing to export non-generated file: $file" >&2
            exit 1
        }
        cp -- "$file" "$export_dir/sqlc/"
    done
    printf '%s\n' "$sha" > "$export_dir/HEAD"
    sqlc version > "$export_dir/SQLC_VERSION"
    (cd "$export_dir/sqlc" && sha256sum -- *.go) > "$export_dir/SHA256SUMS"
    echo "PASS: exported tested SQLC bindings and checksum manifest"
fi
echo "PASS: automated local auth gate for $sha"
if [[ "$mode" == --browser ]]; then
    echo "PENDING: live Google OAuth, SMTP delivery, local HTTP/Vite and production ingress acceptance."
else
    echo "PENDING: real Google OAuth, real SMTP delivery, browser scenarios, production policy and operational review."
fi
