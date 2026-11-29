import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync, existsSync, symlinkSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import test from 'node:test';

const source = resolve(import.meta.dirname, '..');
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
function initialize(path) {
  git(path, 'init', '-b', 'main');
  git(path, 'add', '.');
  git(path, '-c', 'user.name=Demo Test', '-c', 'user.email=demo@example.invalid', '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', 'commit', '-m', 'Initial fixture');
}
function fixture(t) {
  const directory = realpathSync(mkdtempSync(join(tmpdir(), 'multi-repo-demo-test-')));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  for (const role of ['frontend', 'backend']) {
    const repo = join(directory, `demo-${role}`);
    mkdirSync(repo);
    writeFileSync(join(repo, 'README.md'), `${role}\n`);
    initialize(repo);
  }
  const main = join(directory, 'parent with spaces');
  mkdirSync(main);
  for (const file of ['setup.sh', '.gitignore', 'repositories.json', 'scripts']) {
    cpSync(join(source, file), join(main, file), { recursive: true });
  }
  initialize(main);
  writeFileSync(join(main, 'repositories.local.json'), JSON.stringify({
    frontend: '../demo-frontend',
    backend: '../demo-backend',
  }) + '\n');
  return { directory, main };
}
function setup(cwd) {
  return spawnSync('bash', ['setup.sh', '--no-install'], { cwd, encoding: 'utf8' });
}
function successfulSetup(cwd) {
  const result = setup(cwd);
  assert.equal(result.status, 0, result.stdout + result.stderr);
}
function worktree(main, directory, branch) {
  const path = join(directory, branch);
  git(main, 'worktree', 'add', '-b', branch, path);
  return path;
}

test('main and two worktrees get matching branches, shared Git storage, and unique stable ports', (t) => {
  const { directory, main } = fixture(t);
  successfulSetup(main);
  const first = worktree(main, directory, 'feature/one');
  const second = worktree(main, directory, 'feature/two');
  successfulSetup(first);
  successfulSetup(second);
  const ports = [];
  for (const [root, branch] of [[main, 'main'], [first, 'feature/one'], [second, 'feature/two']]) {
    const env = JSON.parse(readFileSync(join(root, '.demo/environment.json'), 'utf8'));
    ports.push(env.web, env.api);
    for (const role of ['frontend', 'backend']) {
      const target = join(root, 'repos', role);
      assert.equal(git(target, 'branch', '--show-current'), branch);
      assert.equal(git(target, 'rev-parse', '--path-format=absolute', '--git-common-dir'), join(main, 'repos', role, '.git'));
    }
  }
  assert.equal(new Set(ports).size, 6);
  const previous = readFileSync(join(first, '.demo/environment.json'), 'utf8');
  writeFileSync(join(first, 'repos/frontend/README.md'), 'Keep my edits\n');
  successfulSetup(first);
  assert.equal(readFileSync(join(first, 'repos/frontend/README.md'), 'utf8'), 'Keep my edits\n');
  assert.equal(readFileSync(join(first, '.demo/environment.json'), 'utf8'), previous);
  assert.equal(git(main, 'status', '--porcelain'), '');
});

test('reuses an existing unchecked-out child branch without resetting its commits', (t) => {
  const { directory, main } = fixture(t);
  successfulSetup(main);
  const backend = join(main, 'repos/backend');
  git(backend, 'branch', 'existing');
  const before = git(backend, 'rev-parse', 'existing');
  const next = worktree(main, directory, 'existing');
  successfulSetup(next);
  assert.equal(git(join(next, 'repos/backend'), 'rev-parse', 'HEAD'), before);
});

test('occupied child branch fails before creating either child and releases setup lock', (t) => {
  const { directory, main } = fixture(t);
  successfulSetup(main);
  git(join(main, 'repos/backend'), 'worktree', 'add', '-b', 'occupied', join(directory, 'elsewhere'));
  const next = worktree(main, directory, 'occupied');
  const result = setup(next);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /already checked out elsewhere/);
  assert.equal(existsSync(join(next, 'repos/frontend')), false);
  assert.equal(existsSync(join(main, '.git/demo-setup.lock')), false);
});

test('refuses unrelated paths and wrong branches without changing them', (t) => {
  const { directory, main } = fixture(t);
  successfulSetup(main);
  const next = worktree(main, directory, 'safe');
  mkdirSync(join(next, 'repos/frontend'), { recursive: true });
  writeFileSync(join(next, 'repos/frontend/keep.txt'), 'mine');
  assert.notEqual(setup(next).status, 0);
  assert.equal(readFileSync(join(next, 'repos/frontend/keep.txt'), 'utf8'), 'mine');
  rmSync(join(next, 'repos/frontend'), { recursive: true });
  successfulSetup(next);
  git(join(next, 'repos/frontend'), 'switch', '-c', 'different');
  const result = setup(next);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Wrong branch/);
  assert.equal(git(join(next, 'repos/frontend'), 'branch', '--show-current'), 'different');
});

test('requires main setup first and refuses a symlink repos directory', (t) => {
  const { directory, main } = fixture(t);
  const next = worktree(main, directory, 'early');
  assert.match(setup(next).stderr, /Run setup in the main parent first/);
  symlinkSync(directory, join(main, 'repos'));
  assert.match(setup(main).stderr, /must not be a symlink/);
});
