#!/usr/bin/env bash
# Packages the committed project sources into the delivery ZIP.
# Uses git archive, so ignored artifacts (.env, node_modules, target, coverage, dist)
# are never included.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
out="${1:-$root/foro-duoc-semana9.zip}"
cd "$root"
git archive --format=zip --prefix=foro-duoc/ -o "$out" HEAD
echo "Delivery package written to $out"
