#!/usr/bin/env bash

die() { printf 'Error: %s\n' "$*" >&2; exit 1; }

init_context() {
  command -v git >/dev/null || die "Git is required."
  command -v node >/dev/null || die "Node.js 22.12+ is required."
  node -e 'const [major, minor] = process.versions.node.split(".").map(Number); if (major < 22 || (major === 22 && minor < 12)) process.exit(1)' || die "Node.js 22.12+ is required."
  root="$(git rev-parse --show-toplevel)"
  [ "$root" = "$(pwd -P)" ] || die "Run this from the parent repository root."
  common_dir="$(git rev-parse --path-format=absolute --git-common-dir)"
  main_root="$(cd "$common_dir/.." && pwd -P)"
  [ -d "$main_root/.git" ] || die "A normal main checkout is required; bare parent repositories are not supported."
  branch="$(git symbolic-ref --quiet --short HEAD)" || die "Detached HEAD is not supported. Check out a named branch."
  [ "$(git -C "$main_root" branch --show-current)" = main ] || die "Keep the parent main checkout on branch main."
}

require_checkout() {
  local target="$1"
  [ ! -L "$target" ] || die "Refusing symlink checkout: $target"
  [ -d "$target" ] || die "Missing checkout: $target. Run setup in the main parent first."
  [ "$(git -C "$target" rev-parse --show-toplevel 2>/dev/null)" = "$target" ] || die "Not the expected Git checkout: $target"
}
