import { createServer } from 'node:net';
import { existsSync, readFileSync, writeFileSync, mkdirSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const validPort = (port) => Number.isInteger(port) && port >= 1024 && port <= 65535;
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

export async function available(port) {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', (error) => error.code === 'EADDRINUSE' || error.code === 'EACCES' ? resolve(false) : reject(error));
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)));
  });
}

export async function allocate(root, registryPath) {
  root = realpathSync(root);
  const registry = existsSync(registryPath) ? readJson(registryPath) : {};
  for (const pair of Object.values(registry)) {
    if (!validPort(pair.web) || !validPort(pair.api) || pair.web === pair.api) throw new Error('Invalid port registry.');
  }
  let ports = registry[root];
  if (!ports) {
    const reserved = new Set(Object.values(registry).flatMap((pair) => [pair.web, pair.api]));
    for (let web = 5100; web < 65000; web += 2) {
      if (!reserved.has(web) && !reserved.has(web + 1) && await available(web) && await available(web + 1)) {
        ports = { web, api: web + 1 };
        break;
      }
    }
    if (!ports) throw new Error('No free demo port pair found.');
    registry[root] = ports;
    writeFileSync(registryPath, JSON.stringify(registry, null, 2) + '\n', { mode: 0o600 });
  }
  mkdirSync(resolve(root, '.demo'), { recursive: true });
  writeFileSync(resolve(root, '.demo/environment.json'), JSON.stringify({ root, ...ports }, null, 2) + '\n');
  console.log(`Web: http://127.0.0.1:${ports.web} | API: http://127.0.0.1:${ports.api}`);
  return ports;
}

export function readEnvironment(root) {
  const env = readJson(resolve(root, '.demo/environment.json'));
  if (env.root !== realpathSync(root) || !validPort(env.web) || !validPort(env.api) || env.web === env.api) {
    throw new Error('Wrong or invalid environment. Run ./setup.sh in this worktree.');
  }
  return env;
}

async function main() {
  const [action, root, argument] = process.argv.slice(2);
  if (action === 'allocate') return allocate(root, argument);
  const env = readEnvironment(root);
  if (action === 'read') {
    if (!['web', 'api'].includes(argument)) throw new Error('Unknown port role.');
    console.log(env[argument]);
  } else if (action === 'check') {
    for (const port of [env.web, env.api]) {
      if (!await available(port)) throw new Error(`Port ${port} is occupied. Stop the conflicting process; ports will not be changed silently.`);
    }
  } else throw new Error('Unknown port command.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
