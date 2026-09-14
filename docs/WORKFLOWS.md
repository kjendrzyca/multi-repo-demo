# Working across repositories

## Repository ownership

The parent owns setup, environment configuration, this workflow, and shared planning. Frontend and backend own their code, local setup, tests, and instructions. Read the relevant child `AGENTS.md` before editing it. Backend `docs/API.md` is the contract; frontend `src/api.ts` consumes it through Vite's proxy.

Each repo has independent status, commits, branches, and remotes. A parent commit never includes ignored child code. For a cross-repo change, record the affected branches and compatible commits or PRs in one shared plan. Review interface compatibility and deployment order before publishing; this local demo does not deploy anything.

## Initial clones and later worktrees

`setup.sh` is the entry point in every parent checkout. It dispatches to `scripts/main-setup.sh` in the main checkout and `scripts/worktree-setup.sh` elsewhere, under a shared setup lock. Do not invoke the inner scripts directly.

Main setup clones each dependency once. Relative sources in `repositories.json` are relative to the main parent checkout. An optional ignored `repositories.local.json` in that main checkout replaces the source map for local paths or future Git URLs. No credentials belong in either file. Source overrides must contain both `frontend` and `backend` entries.

The initial sibling source repos and the prepared clones have different working directories. Choose where to edit deliberately: later demo work happens in `repos/frontend` and `repos/backend`. Those clones do not automatically update their source repos. Before future GitHub publication, choose the authoritative commits and explicitly update origins; do not assume local source repos include work done in clones.

Linked setup reads the existing main clones and creates child worktrees. It does not fetch or pull. New branches start at each clone's local `main`. Existing branches are reused without reset; if already checked out elsewhere, setup stops. A dirty matching checkout is preserved. Existing unrelated directories, wrong branches, and symlink destinations are rejected rather than overwritten.

For `feature/task-priority`, use a matching parent path such as `../worktrees/feature/task-priority`. The two children use that branch name while retaining their fixed `repos/frontend` and `repos/backend` directory names.

## Ports and runtime

Setup reserves distinct port pairs across all worktrees of this parent, even when their servers are stopped. The registry lives in the parent's shared Git directory as `demo-ports.json`. Each environment receives an ignored `.demo/environment.json` with its own path and assigned ports. Ports start at 5100/5101 and increase in pairs, skipping reserved or occupied ports.

`dev.sh` validates configuration, exports `DEMO_WEB_PORT`, `DEMO_API_PORT`, and `DEMO_ENVIRONMENT`, and launches local mprocs using `mprocs.yaml`. Both servers bind to `127.0.0.1`. Frontend `/api` requests reach only the selected backend. Both servers reject occupied ports rather than silently picking another one.

Allocation is not an OS-level port reservation: an unrelated process can claim a port after setup. If runtime reports a collision, identify and stop the conflicting process or deliberately revise that environment's registry entry while all affected environments are stopped, then rerun setup. Never kill an unknown process automatically. Reservations for removed environments remain until explicitly pruned from the registry.

## Repeated setup and recovery

Rerunning `./setup.sh` preserves branches, source edits, and port assignments. It runs `npm ci`, so stop dev processes first. `./setup.sh --no-install` validates/reuses worktrees and configuration without replacing dependencies; it is useful for diagnostics, not a complete first setup.

If setup fails partway through, fix the reported problem and rerun it. Already-created matching worktrees are reused. The setup lock is removed on normal exit, including errors. After a hard crash, first ensure no setup is running, then remove the reported empty `demo-setup.lock` directory with `rmdir`.

Keep the main parent and main dependency checkouts on `main`. Detached parent HEAD is unsupported. Do not rename a prepared branch without coordinating all three repositories. This setup does not copy secrets, share node_modules, or require a symlink template because this demo has no such files.

## Removing an environment

Stop its mprocs session first. Check each of its three repos for uncommitted and untracked work. Preserve any work before removal. From the parent main checkout, remove children before the parent, without `--force`:

```bash
git -C repos/frontend worktree remove ../../../worktrees/demo-isolation/repos/frontend
git -C repos/backend worktree remove ../../../worktrees/demo-isolation/repos/backend
git worktree remove ../worktrees/demo-isolation
```

These paths match the README example. Generated dependency files are ignored; Git refuses removal of tracked modifications and ordinary untracked files. Branches remain after worktree removal. Delete them only as a separate deliberate action. Never delete a parent worktree directory recursively: that can leave dangling child registrations or discard work.
