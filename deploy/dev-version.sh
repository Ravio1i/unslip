#!/usr/bin/env bash
# Version eines Stands ohne Release: <letzte Version>-dev+<Commit>, z. B. 0.3.0-dev+43dbb1b.
# Braucht die Tags im Checkout (fetch-depth: 0). Ohne Tag vX.Y.Z: 0.0.0-dev+<Commit>.
set -euo pipefail
tag=$(git describe --tags --abbrev=0 --match 'v[0-9]*.[0-9]*.[0-9]*' --exclude '*-*' --exclude '*+*' 2>/dev/null || true)
base=${tag#v}
[[ "$base" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || base=0.0.0
echo "$base-dev+$(git rev-parse --short=7 HEAD)"
