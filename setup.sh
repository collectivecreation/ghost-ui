#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! command -v node >/dev/null || ! node -e 'process.exit(parseInt(process.versions.node, 10) < 26 ? 1 : 0)'; then
  echo 'Install Node.js 26 or later with npm, then run ./setup.sh again.' >&2
  exit 1
fi
npm ci
