#!/usr/bin/env bash
# Local development only — not used in CI.
set -euo pipefail

git fetch origin
git checkout main
git reset --hard origin/main
pnpm sync