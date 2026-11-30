import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const required = ['Dockerfile', 'docker-compose.yml', 'nginx.conf', 'README.md', 'src/App.tsx'];
const missing = required.filter((file) => !existsSync(path.join(root, file)));
if (missing.length) throw new Error(`Missing required files: ${missing.join(', ')}`);

const extensions = new Set(['.ts', '.tsx', '.css']);
const files = [];
function collect(directory) {
  for (const entry of readdirSync(directory)) {
    const fullPath = path.join(directory, entry);
    if (statSync(fullPath).isDirectory()) collect(fullPath);
    else if (extensions.has(path.extname(entry))) files.push(fullPath);
  }
}
collect(path.join(root, 'src'));
collect(path.join(root, 'tests'));
const lineCount = files.reduce((total, file) => total + readFileSync(file, 'utf8').split(/\r?\n/).length, 0);
if (lineCount < 300) throw new Error(`Only ${lineCount} original source lines; at least 300 expected.`);

const compose = readFileSync(path.join(root, 'docker-compose.yml'), 'utf8');
if (!compose.includes('"3000:80"')) throw new Error('Docker Compose does not expose port 3000:80.');
const packageJson = readFileSync(path.join(root, 'package.json'), 'utf8');
if (/sk-[a-z0-9]{20,}|AIza[a-z0-9_-]{20,}/i.test(packageJson)) throw new Error('Possible secret found.');

console.log(`Project structure validated: ${lineCount} original source lines across ${files.length} files; Docker port 3000:80; required files present.`);
