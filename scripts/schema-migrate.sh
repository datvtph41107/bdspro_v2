#!/usr/bin/env bash
# Explicit development migration workflow; never adopt legacy metadata.
set -euo pipefail
export LC_ALL=C
: "${DATABASE_URL:?DATABASE_URL is required}"
dir=${MIGRATION_DIR:-db/migrations}
mode=${1:?expected up, up1, tables, down or down1}
command -v psql >/dev/null || { echo "Install PostgreSQL client (psql)." >&2; exit 1; }
bash scripts/check-schema-baseline.sh "$dir"
files=("$dir"/*.up.sql)
first=${files[0]##*/}; first=$((10#${first%%_*}))
last=${files[${#files[@]}-1]##*/}; last=$((10#${last%%_*}))
psql_db() { psql -X -v ON_ERROR_STOP=1 "$DATABASE_URL" "$@"; }
read_state() {
    local exists
    exists=$(psql_db -Atc "SELECT to_regclass('public.schema_migrations') IS NOT NULL") || return
    if [[ $exists == t ]]; then
        psql_db -Atc "SELECT version::text || ':' || dirty::text FROM public.schema_migrations"
    fi
}
fingerprint() {
    local through=$1 file version
    for file in "${files[@]}"; do
        version=${file##*/}; version=$((10#${version%%_*}))
        ((version <= through)) || break
        printf '%s\0' "${file##*/}"
        cat "$file"
        printf '\0'
    done | sha256sum | cut -d ' ' -f 1
}
stamp_state() {
    local state version stamp
    state=$(read_state)
    if [[ -z $state ]]; then
        psql_db -c "COMMENT ON TABLE public.schema_migrations IS NULL"
        return
    fi
    [[ $state =~ ^([0-9]+):false$ ]] || { echo "Cannot stamp dirty or unknown state." >&2; return 1; }
    version=${BASH_REMATCH[1]}
    stamp=$(fingerprint "$version")
    [[ $stamp =~ ^[0-9a-f]{64}$ ]] || { echo "Invalid baseline fingerprint" >&2; return 1; }
    psql_db -c "COMMENT ON TABLE public.schema_migrations IS 'bdspro-baseline-sha256:$stamp'"
}
[[ $(psql_db -Atc 'SELECT current_schema()') == public ]] || { echo "Expected public schema." >&2; exit 1; }
state=$(read_state)
if [[ -z $state ]]; then
    count=$(psql_db -Atc "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f') AND c.relname<>'schema_migrations'")
    [[ $count == 0 ]] || { echo "Refusing nonempty unversioned database." >&2; exit 1; }
else
    [[ $state =~ ^([0-9]+):false$ ]] || { echo "Dirty or unknown schema state: $state. Do not force automatically." >&2; exit 1; }
    version=${BASH_REMATCH[1]}
    ((version >= first && version <= last)) || { echo "Legacy or incompatible schema $state; use a fresh development database, never force." >&2; exit 1; }
    stored=$(psql_db -Atc "SELECT obj_description('public.schema_migrations'::regclass,'pg_class')")
    expected="bdspro-baseline-sha256:$(fingerprint "$version")"
    [[ $stored == "$expected" ]] || { echo "Applied CREATE files changed or fingerprint missing; rebuild a fresh development database." >&2; exit 1; }
fi
case "$mode" in
    up|up1|tables)
        if [[ $mode != up1 ]]; then
            migrate -path "$dir" -database "$DATABASE_URL" -verbose up
        else
            migrate -path "$dir" -database "$DATABASE_URL" -verbose up 1
        fi
        stamp_state
        if [[ $mode != tables && $(read_state) == "$last:false" ]]; then
            psql_db -1 -f db/runtime/identity.sql -f db/runtime/active_sessions.sql -f db/runtime/security_events.sql -f db/runtime/cleanup.sql
        fi
        ;;
    down|down1)
        [[ ${ALLOW_SCHEMA_DOWN:-} == yes ]] || { echo "Down destroys table data; rerun with ALLOW_SCHEMA_DOWN=yes for a disposable database only." >&2; exit 1; }
        [[ -n $state ]] || { echo "No migration to downgrade." >&2; exit 1; }
        psql_db -1 -f db/runtime/detach.sql
        if [[ $mode == down ]]; then
            migrate -path "$dir" -database "$DATABASE_URL" -verbose down -all
        else
            migrate -path "$dir" -database "$DATABASE_URL" -verbose down 1
        fi
        stamp_state
        ;;
    *) echo "Unknown migration operation: $mode" >&2; exit 2;;
esac
