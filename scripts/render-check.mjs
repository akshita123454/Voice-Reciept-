import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const candidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const browser = candidates.find((candidate) => existsSync(candidate));
if (!browser) throw new Error('Chrome or Edge is required for the rendered-page check.');

const result = spawnSync(browser, [
  '--headless',
  '--disable-gpu',
  '--dump-dom',
  'http://localhost:3000',
], { encoding: 'utf8' });
if (result.status !== 0) throw new Error(result.stderr || 'Headless browser failed.');

const requiredText = [
  'Voice Work Receipt',
  'The conversation that sets the wage should not disappear.',
  'Start a voice receipt',
  '₹750/day',
  'हिन्दी',
  'বাংলা',
  'తెలుగు',
];
const missing = requiredText.filter((text) => !result.stdout.includes(text));
if (missing.length) throw new Error(`Rendered main screen is missing: ${missing.join(', ')}`);
console.log('Rendered app validated in a real browser: title, problem, wage example and primary voice action are present.');
