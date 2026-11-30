import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readmePath = path.join(root, 'README.md');
const text = readFileSync(readmePath, 'utf8');
const lines = text.split(/\r?\n/);

if (text.includes('\0')) throw new Error('README contains a NUL byte and may not render on GitHub.');
if (!text.startsWith('# Voice Work Receipt\n')) throw new Error('README must start with one H1 heading.');
if (/Reciept/i.test(text)) throw new Error('README contains the misspelling “Reciept”.');

const requiredSections = [
  '## Problem', '## Solution', '## Quick Start with Docker', '## Browser Requirements',
  '## Local Development', '## Architecture', '## Project Structure',
  '## Dependencies and Limitations', '## Documentation and Submission Files',
];
for (const section of requiredSections) {
  if (!text.includes(section)) throw new Error(`README is missing: ${section}`);
}

for (let index = 1; index < lines.length; index += 1) {
  if (lines[index].startsWith('##') && lines[index - 1] !== '') {
    throw new Error(`Heading on line ${index + 1} needs a blank line before it.`);
  }
}

const fenceCount = (text.match(/```/g) ?? []).length;
if (fenceCount % 2 !== 0) throw new Error('README contains an unclosed code fence.');

const localImages = [...text.matchAll(/!\[[^\]]*\]\((?!https?:)([^)]+)\)/g)].map((match) => match[1]);
for (const image of localImages) {
  if (!existsSync(path.join(root, image))) throw new Error(`README image does not exist: ${image}`);
}

for (const command of ['docker compose up', 'docker compose down', 'npm run dev', 'npm test', 'npm run build']) {
  if (!text.includes(command)) throw new Error(`README is missing command: ${command}`);
}

console.log(`README validated: UTF-8 text, ${lines.length} lines, ${requiredSections.length} required sections, balanced code fences, and valid local images.`);
