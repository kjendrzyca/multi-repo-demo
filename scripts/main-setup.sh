#!/usr/bin/env bash
set -euo pipefail
source scripts/common.sh
init_context
[ "$root" = "$main_root" ] || die "Use ./setup.sh in the linked worktree."
[ ! -L "$root/repos" ] || die "repos/ must not be a symlink."

# Validate both destinations before cloning either one.
for role in frontend backend; do
  source_repo="$(node scripts/repositories.mjs "$main_root" "$role")"
  target="$root/repos/$role"
  if [ -e "$target" ] || [ -L "$target" ]; then
    require_checkout "$target"
    [ -d "$target/.git" ] || die "Main dependency must be a clone: $target"
    [ "$(git -C "$target" remote get-url origin)" = "$source_repo" ] || die "Unexpected origin in $target. No changes made to it."
    [ "$(git -C "$target" branch --show-current)" = main ] || die "Keep $target on main."
  fi
done
mkdir -p repos
for role in frontend backend; do
  target="$root/repos/$role"
  if [ ! -e "$target" ]; then
    source_repo="$(node scripts/repositories.mjs "$main_root" "$role")"
    git clone --no-hardlinks --branch main -- "$source_repo" "$target"
  fi
done
