#!/usr/bin/env bash
# Serialize all publications, rollbacks and explicit retention pruning.
set -euo pipefail
case "${1:-}" in
  --rollback) root_arg=${2:?usage: --rollback ROOT OLD_ID NEW_ID} ;;
  --prune) root_arg=${2:?usage: --prune ROOT} ;;
  *) root_arg=${2:?usage: DIST ROOT RELEASE_ID} ;;
esac
root=$(realpath -m -- "$root_arg")
repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
[[ $root != / && $root != "$repo" && $root != "$repo/"* && $repo != "$root/"* ]] ||
  { echo "Use a dedicated release root outside source checkout" >&2; exit 1; }
mkdir -p -- "$root"
exec 9>"$root/.publish.lock"
flock -x 9
node "$repo/deploy/frontend-release.mjs" "$root" "$@"
