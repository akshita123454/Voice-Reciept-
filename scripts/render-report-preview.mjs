import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'docs', 'project-report.html');
const output = path.join(root, 'docs', 'report-preview.png');
const candidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean);
const browser = candidates.find((candidate) => existsSync(candidate));
if (!browser) throw new Error('Chrome or Edge was not found.');

const result = spawnSync(browser, [
  '--headless', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
  '--window-size=794,1123', `--screenshot=${output}`, pathToFileURL(source).href,
], { stdio: 'inherit' });
if (result.status !== 0 || !existsSync(output)) process.exit(result.status || 1);
console.log(`Created report preview: ${output}`);
