#!/usr/bin/env bash
# Local filesystem release publisher. No server reload or remote deployment.
set -euo pipefail
source_dir=$(realpath "${1:?usage: publish-frontend.sh DIST RELEASE_ROOT RELEASE_ID}")
root=$(realpath -m "${2:?release root required}")
id=${3:?release ID required}
[[ $id =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || { echo "Invalid release ID" >&2; exit 1; }
repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
[[ $root != / && $root != "$repo" && $root != "$repo/"* ]] || { echo "Use a dedicated release root outside source checkout" >&2; exit 1; }
node "$repo/frontend/scripts/check-dist.mjs" "$source_dir"
mkdir -p "$root/releases"
exec 9>"$root/.publish.lock"
flock -x 9
target="$root/releases/$id"
[[ ! -e $target && ! -L $target ]] || { echo "Release already exists" >&2; exit 1; }
stage=$(mktemp -d "$root/releases/.stage.XXXXXXXX")
link_dir=$(mktemp -d "$root/.link.XXXXXXXX")
cleanup(){ rm -rf -- "$stage" "$link_dir"; }
trap cleanup EXIT
mkdir "$stage/assets"
if [[ -e $root/current || -L $root/current ]]; then
    [[ -L $root/current ]] || { echo "current must be a release symlink" >&2; exit 1; }
    previous=$(realpath "$root/current")
    [[ $previous == "$root/releases/"* && -d $previous/assets ]] || { echo "Invalid current release" >&2; exit 1; }
    node "$repo/frontend/scripts/check-dist.mjs" "$previous"
    cp -a "$previous/assets/." "$stage/assets/"
fi
for asset in "$source_dir"/assets/*; do
    name=${asset##*/}
    if [[ -e $stage/assets/$name ]]; then
        cmp -s "$asset" "$stage/assets/$name" || { echo "Hashed asset collision: $name" >&2; exit 1; }
    else
        cp -- "$asset" "$stage/assets/$name"
    fi
done
cp -- "$source_dir/index.html" "$stage/index.html"
node "$repo/frontend/scripts/check-dist.mjs" "$stage"
chmod 755 "$stage" "$stage/assets"
chmod 644 "$stage/index.html" "$stage/assets/"*
mv -T -- "$stage" "$target"
ln -s "releases/$id" "$link_dir/current"
mv -Tf -- "$link_dir/current" "$root/current"
printf 'Published %s -> %s\n' "$root/current" "$target"
