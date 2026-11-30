import { existsSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pdf = path.join(root, 'docs', 'voice-work-receipt-report.pdf');
if (!existsSync(pdf)) throw new Error('Project report PDF not found. Run npm run report:pdf first.');

const size = statSync(pdf).size;
if (size > 10 * 1024 * 1024) throw new Error(`PDF is over 10 MB: ${size} bytes`);

const candidates = [
  'C:\\Program Files\\Git\\mingw64\\bin\\pdftotext.exe',
  '/usr/bin/pdftotext',
  'pdftotext',
];
let text = '';
for (const command of candidates) {
  if (command !== 'pdftotext' && !existsSync(command)) continue;
  const result = spawnSync(command, ['-layout', pdf, '-'], { encoding: 'utf8' });
  if (result.status === 0) { text = result.stdout; break; }
}
if (!text.trim()) throw new Error('Could not extract selectable text from the pitch PDF.');

const pages = text.split('\f').filter((page) => page.trim());
const pageCount = pages.length;
if (pageCount !== 10) throw new Error(`Expected 10 report pages, found ${pageCount}.`);
if (pageCount > 30) throw new Error(`PDF has ${pageCount} pages; maximum is 30.`);

const expectedPageText = [
  'Figure 1. Main screen of the working Docker prototype.',
  'Proposed solution',
  'Language handling',
  'The browser speech engine still requires',
  'Pilot and 1% figures are planning assumptions',
  'The current build deliberately avoids a paid AI model',
  'How dependency decisions will be made',
  'Before a real launch',
  'The launch goal is not the largest download number',
  'The conversation that sets the wage becomes a receipt both sides can hear.',
];
expectedPageText.forEach((phrase, index) => {
  const page = pages[index]?.replace(/\s+/g, ' ') ?? '';
  if (!page.includes(phrase)) throw new Error(`Page ${index + 1} may be clipped or incomplete; missing: ${phrase}`);
  if (!page.includes(`Page ${index + 1} of 10`)) throw new Error(`Page ${index + 1} footer is missing.`);
});

const normalizedText = text.replace(/\s+/g, ' ').trim();
const requiredPhrases = [
  'Voice Work Receipt',
  'Problem and solution',
  'Target users and addressable market',
  'Third-party dependencies and risks',
  'Go-to-market and launch plan',
  'Success means fewer disputed paydays',
];
const missing = requiredPhrases.filter((phrase) => !normalizedText.toLowerCase().includes(phrase.toLowerCase()));
if (missing.length) throw new Error(`PDF text is missing: ${missing.join(', ')}`);

console.log(`Project report PDF validated: ${pageCount} pages, ${Math.ceil(size / 1024)} KB, ${text.trim().length} selectable text characters.`);
