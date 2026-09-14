#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
source scripts/common.sh
init_context
[ -f .demo/environment.json ] || die "Run ./setup.sh first."
[ -x node_modules/.bin/mprocs ] || die "Local mprocs is missing. Run ./setup.sh."
for role in frontend backend; do
  require_checkout "$root/repos/$role"
  [ "$(git -C "repos/$role" branch --show-current)" = "$branch" ] || die "$role is on the wrong branch. Run ./setup.sh."
done
node scripts/ports.mjs check "$root"
export DEMO_WEB_PORT="$(node scripts/ports.mjs read "$root" web)"
export DEMO_API_PORT="$(node scripts/ports.mjs read "$root" api)"
export DEMO_ENVIRONMENT="$branch"
printf 'Environment: %s\nWeb: http://127.0.0.1:%s\nAPI: http://127.0.0.1:%s\n' "$branch" "$DEMO_WEB_PORT" "$DEMO_API_PORT"
exec ./node_modules/.bin/mprocs --config mprocs.yaml
