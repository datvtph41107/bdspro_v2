#!/usr/bin/env bash
# Canonical SQLC toolchain for local generation and isolated drift checks.
# No .env, database connection, application build, or test execution.
set -euo pipefail
umask 077
expected=v1.31.1
mode=${1:-}
if [[ $# -ne 1 || ( "$mode" != generate && "$mode" != check ) ]]; then
    echo "Usage: bash scripts/sqlc.sh {generate|check}" >&2
    exit 2
fi
command -v sqlc >/dev/null || { echo "BLOCKED: sqlc $expected is required" >&2; exit 1; }
actual=$(sqlc version)
if [[ "$actual" != "$expected" ]]; then
    printf 'BLOCKED: expected sqlc %s; found %s\n' "$expected" "$actual" >&2
    exit 1
fi
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
cd "$root"
if [[ "$mode" == generate ]]; then
    sqlc generate
    exit 0
fi
# Generate from current working SQL, not an older Git revision. A clean
# directory detects missing and obsolete generated files as well as drift.
lab=$(mktemp -d)
trap 'rm -rf -- "$lab"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
mkdir -p "$lab/db"
cp -- sqlc.yaml "$lab/"
cp -R -- db/migrations db/query "$lab/db/"
(cd "$lab" && sqlc generate)
if ! diff -qr db/sqlc "$lab/db/sqlc"; then
    echo "FAIL: db/sqlc differs from clean sqlc output." >&2
    echo "Run make sqlc, review generated changes (including stale files), then make sqlc-check." >&2
    exit 1
fi
printf 'PASS: db/sqlc matches clean %s output\n' "$expected"
