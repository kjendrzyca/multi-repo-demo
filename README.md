# Multi-repo worktree demo

A small task-list application in three independent Git repositories. The parent prepares matching frontend and backend worktrees, assigns separate ports, and runs both processes in mprocs.

```text
Browser -> Vite + React -> /api proxy -> Express -> in-memory tasks
           repos/frontend               repos/backend
```

## First setup

Requires Git, Bash, Node.js 22.12+ and npm on macOS or Linux. The locally pinned mprocs package is installed by setup; no global installation is needed.

You need access to all three private GitHub repositories: `multi-repo-demo`, `multi-repo-demo-frontend`, and `multi-repo-demo-backend`. Configure an SSH key for your GitHub account before setup; do not put private keys or tokens in the repository.

Clone only the parent repository. Setup clones the frontend and backend for you:

```bash
git clone git@github.com:kjendrzyca/multi-repo-demo.git
cd multi-repo-demo
./setup.sh
./dev.sh
```

Setup clones the sources listed in `repositories.json` into ignored `repos/frontend` and `repos/backend`, installs locked dependencies, runs child typechecks, and prints the two URLs. `dev.sh` opens mprocs with a backend and frontend panel. Open the printed frontend URL. Use the process list to switch logs; press `q` there to stop both. Ctrl+C inside a terminal panel can affect only that selected process.

## A second environment

From the parent main checkout, create a named worktree and run its setup:

```bash
git worktree add -b demo-isolation ../worktrees/demo-isolation
cd ../worktrees/demo-isolation
./setup.sh
./dev.sh
```

Setup creates child worktrees inside this environment, both on `demo-isolation`, starting from each child clone's local `main`. The parent environment directory and branch have the same name; child directories remain `repos/frontend` and `repos/backend`.

Keep the main environment running in another terminal. Each environment has separate ports and its own backend data. Add a task in one browser window; it will not appear in the other. The page header shows the backend branch and frontend address. Restarting a backend restores its initial two tasks.

## Checks and coordination

```bash
npm run verify
git status --short
git -C repos/frontend status --short
git -C repos/backend status --short
```

`verify` runs setup tests, frontend/backend typechecks and builds, and backend API tests. Browser checks remain a separate step: add a task, mark it complete, refresh, and confirm another environment has different data.

- [Worktree workflow, recovery, and cleanup](docs/WORKFLOWS.md)
- [Backend API contract](repos/backend/docs/API.md) (available after setup)
- [Shared execution-plan guide](docs/exec-plans/create-plan-file.md)
- [mprocs documentation](https://github.com/pvolok/dekit/blob/v0.9.6/README.md)

This is a local development demo. No authentication, persistent storage, deployment, CI, or prepared feature exercise is included.
