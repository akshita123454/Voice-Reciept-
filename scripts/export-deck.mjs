import { existsSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'docs', 'project-report.html');
const output = path.join(root, 'docs', 'voice-work-receipt-report.pdf');
const candidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const browser = candidates.find((candidate) => existsSync(candidate));

if (!browser) {
  console.error('No Chrome or Edge executable found. Set CHROME_PATH and run again.');
  process.exit(1);
}

const result = spawnSync(browser, [
  '--headless',
  '--disable-gpu',
  '--no-pdf-header-footer',
  '--allow-file-access-from-files',
  `--print-to-pdf=${output}`,
  pathToFileURL(source).href,
], { stdio: 'inherit' });

if (result.status !== 0 || !existsSync(output)) process.exit(result.status || 1);
console.log(`Created ${output} (${Math.ceil(statSync(output).size / 1024)} KB)`);
