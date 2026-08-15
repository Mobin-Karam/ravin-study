#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
node --check "$ROOT/content/main.js"
node --check "$ROOT/content/markdown.js"
node --check "$ROOT/shared/i18n.js"
node --check "$ROOT/popup/popup.js"
python3 -m json.tool "$ROOT/manifest.json" >/dev/null
printf 'Ravin Study Companion source checks passed.\n'
