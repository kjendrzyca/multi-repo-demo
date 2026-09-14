# Multi-repo demo

- This repository coordinates two independent repositories. It is not a monorepo or a submodule checkout.
- Start with `README.md` for setup, `docs/WORKFLOWS.md` for worktree operations, and `repos/backend/docs/API.md` for the HTTP contract after setup.
- `repos/frontend` owns React UI and the API client; `repos/backend` owns the Express API and process-local tasks. Read each repository's `AGENTS.md` before changing it.
- Run `./setup.sh` once in the main checkout and once in each new parent worktree. Run `./dev.sh` to start the current environment, never another worktree's frontend/backend combination.
- Keep the main checkout and its dependency clones on `main`. Feature branches use matching names across all three repos. Do not reset, auto-pull, force-checkout, or overwrite conflicting paths during setup.
- For a change spanning repositories, use `docs/exec-plans/create-plan-file.md`; record affected repos, branches, interface changes, verification, and any deployment order. Small local changes do not need a plan.
- Git status, commits, and push are separate per repo. Check all three statuses. Do not stage `repos/` in this repository or push without approval.
- Verify with `npm run verify` after setup. For UI behavior, run the matching environment and use a dedicated agent-browser session; check the visible environment name, create/complete a task, and close the browser session afterwards.
- Update `README.md` or `docs/WORKFLOWS.md` in the same commit when setup, branch handling, port assignment, or runtime commands change. Update backend `docs/API.md` with API changes and check frontend compatibility in the same cross-repo change.
- Keep this demo small: no authentication, database, CI, bots, MCP, or shared-types package. Local machine state stays in ignored `.demo/`, local source overrides in ignored `repositories.local.json`.
