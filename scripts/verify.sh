#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
bash -n setup.sh dev.sh scripts/common.sh scripts/main-setup.sh scripts/worktree-setup.sh scripts/verify.sh
npm test
for role in frontend backend; do
  (cd "repos/$role" && npm run typecheck && npm run build)
done
(cd repos/backend && npm test)
