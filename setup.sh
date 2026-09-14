#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
source scripts/common.sh
init_context

no_install=0
case "${1:-}" in
  --no-install) no_install=1 ;;
  '') ;;
  *) die "Usage: ./setup.sh [--no-install]" ;;
esac
[ "$#" -le 1 ] || die "Usage: ./setup.sh [--no-install]"

lock="$common_dir/demo-setup.lock"
mkdir "$lock" 2>/dev/null || die "Another setup holds $lock. Wait for it; if it crashed, check before removing the empty lock directory."
trap 'rmdir "$lock"' EXIT

if [ "$root" = "$main_root" ]; then
  bash scripts/main-setup.sh
else
  bash scripts/worktree-setup.sh
fi
node scripts/ports.mjs allocate "$root" "$common_dir/demo-ports.json"

if [ "$no_install" = 0 ]; then
  npm ci --no-audit --no-fund
  for role in frontend backend; do
    (cd "repos/$role" && bash setup.sh)
  done
fi
printf 'Ready: %s (%s). Run ./dev.sh\n' "$root" "$branch"
