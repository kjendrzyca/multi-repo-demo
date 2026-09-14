import { readFileSync, existsSync, realpathSync } from 'node:fs';
import { resolve, isAbsolute } from 'node:path';

const [mainRoot, role] = process.argv.slice(2);
const configPath = resolve(mainRoot, existsSync(resolve(mainRoot, 'repositories.local.json')) ? 'repositories.local.json' : 'repositories.json');
const config = JSON.parse(readFileSync(configPath, 'utf8'));
const source = config[role];
if (typeof source !== 'string' || !source || source.startsWith('-') || /[\r\n\0]/.test(source)) {
  throw new Error(`Expected a repository source for ${role} in ${configPath}`);
}
const local = source.startsWith('.') || isAbsolute(source);
console.log(local ? realpathSync(resolve(mainRoot, source)) : source);
