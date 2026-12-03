#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
shopt -s nullglob
dir=${1:-db/migrations}
files=("$dir"/*.up.sql)
(("${#files[@]}" > 0)) || { echo "No table migrations" >&2; exit 1; }
declare -A tables=() versions=()
expected_version=1
for file in "${files[@]}"; do
    base=${file##*/}
    [[ $base =~ ^([0-9]{6})_create_([a-z][a-z0-9_]*)\.up\.sql$ ]] || { echo "Invalid migration: $file" >&2; exit 1; }
    version=${BASH_REMATCH[1]}
    table=${BASH_REMATCH[2]}
    ((10#$version == expected_version)) || { printf 'Expected migration version %06d, got %s\n' "$expected_version" "$version" >&2; exit 1; }
    expected_version=$((expected_version + 1))
    [[ -z ${tables[$table]+x} && -z ${versions[$version]+x} ]] || { echo "Duplicate table/version: $file" >&2; exit 1; }
    tables[$table]=1; versions[$version]=1
    [[ $(grep -Eic '^CREATE TABLE ' "$file") == 1 ]] && grep -Fxq "CREATE TABLE $table (" "$file" || { echo "Invalid table owner: $file" >&2; exit 1; }
    [[ $(grep -o ";" "$file" | wc -l) == 1 && $(tail -n 1 "$file") == ");" ]] || { echo "Expected exactly one CREATE TABLE statement: $file" >&2; exit 1; }
    # Baseline files contain only column declarations, PK, defaults and types.
    if grep -Eiq '\b(ALTER|REFERENCES|FOREIGN|CHECK|UNIQUE|INDEX|TRIGGER|FUNCTION|VIEW|INSERT|UPDATE|DELETE|CASCADE|DROP|CONSTRAINT|EXCLUDE)\b' "$file"; then
        echo "Non-baseline SQL: $file" >&2; exit 1
    fi
    down=${file%.up.sql}.down.sql
    [[ -f $down && $(cat "$down") == "DROP TABLE $table;" ]] || { echo "Invalid down: $down" >&2; exit 1; }
done
downs=("$dir"/*.down.sql)
(("${#downs[@]}" == "${#files[@]}")) || { echo "Unpaired down migration" >&2; exit 1; }
printf 'Canonical table baseline: %s pairs\n' "${#files[@]}"
