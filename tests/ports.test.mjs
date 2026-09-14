import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { allocate, available, readEnvironment } from '../scripts/ports.mjs';

test('port availability detects a live listener and a released socket', async () => {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  try { assert.equal(await available(port), false); }
  finally { await new Promise((resolve) => server.close(resolve)); }
  assert.equal(await available(port), true);
});

test('reserved ports stay distinct while servers are stopped; stale environment copies are rejected', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'demo-ports-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const first = join(directory, 'first');
  const second = join(directory, 'second');
  mkdirSync(first); mkdirSync(second);
  const registry = join(directory, 'ports.json');
  const a = await allocate(first, registry);
  const b = await allocate(second, registry);
  assert.equal(new Set([a.web, a.api, b.web, b.api]).size, 4);
  assert.deepEqual(await allocate(first, registry), a);
  writeFileSync(join(second, '.demo/environment.json'), JSON.stringify(readEnvironment(first)));
  assert.throws(() => readEnvironment(second), /Wrong or invalid environment/);
});
