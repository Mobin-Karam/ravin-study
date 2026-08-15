#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$ROOT/manifest.json")"
DIST="$ROOT/dist"
mkdir -p "$DIST"
rm -f "$DIST"/*.zip "$DIST"/*.xpi
(
  cd "$ROOT"
  zip -r -q "$DIST/ravin-study-companion-v${VERSION}.zip" manifest.json shared content popup icons README.md CHANGELOG.md PRIVACY.md LICENSE docs \
    -x '*/.DS_Store'
)
cp "$DIST/ravin-study-companion-v${VERSION}.zip" "$DIST/ravin-study-companion-v${VERSION}-unsigned.xpi"
printf 'Created:\n  %s\n  %s\n' \
  "$DIST/ravin-study-companion-v${VERSION}.zip" \
  "$DIST/ravin-study-companion-v${VERSION}-unsigned.xpi"
