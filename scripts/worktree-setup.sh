#!/usr/bin/env bash
set -euo pipefail
source scripts/common.sh
init_context
[ "$root" != "$main_root" ] || die "Use ./setup.sh in the main checkout."
[ ! -L "$root/repos" ] || die "repos/ must not be a symlink."

# Refuse conflicts up front, preserving existing work and branch assignments.
for role in frontend backend; do
  base="$main_root/repos/$role"
  target="$root/repos/$role"
  require_checkout "$base"
  [ -d "$base/.git" ] || die "Main dependency must be a clone: $base"
  [ "$(git -C "$base" branch --show-current)" = main ] || die "Keep $base on main."
  if [ -e "$target" ] || [ -L "$target" ]; then
    require_checkout "$target"
    [ "$(git -C "$target" rev-parse --path-format=absolute --git-common-dir)" = "$base/.git" ] || die "Wrong repository at $target."
    [ "$(git -C "$target" branch --show-current)" = "$branch" ] || die "Wrong branch at $target; expected $branch."
  elif git -C "$base" worktree list --porcelain | grep -Fxq "branch refs/heads/$branch"; then
    die "$role branch $branch is already checked out elsewhere. Choose another parent branch or explicitly move that worktree."
  fi
done
mkdir -p repos
for role in frontend backend; do
  base="$main_root/repos/$role"
  target="$root/repos/$role"
  if [ ! -e "$target" ]; then
    if git -C "$base" show-ref --verify --quiet "refs/heads/$branch"; then
      git -C "$base" worktree add -- "$target" "$branch"
    else
      git -C "$base" worktree add -b "$branch" -- "$target" main
    fi
  fi
done
