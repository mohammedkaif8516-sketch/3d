import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';

const root = process.cwd();
const parts = readdirSync(root)
  .filter((f) => /^part\d+\.md$/i.test(f))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

if (!parts.length) console.log('No part1.md, part2.md ... found here.');

for (const part of parts) {
  const lines = readFileSync(part, 'utf8').split(/\r?\n/);
  let path = null;
  let count = 0;

  for (let i = 0; i < lines.length; i++) {
    // A heading such as: ### `src/main.js`
    const heading = lines[i].match(/^#{2,4}\s.*?`([^`]+\.\w+)`/);
    if (heading) { path = heading[1]; continue; }

    const open = lines[i].match(/^(`{3,})/);
    if (!open) continue;

    const close = new RegExp('^`{' + open[1].length + ',}\\s*$');
    const body = [];
    for (i++; i < lines.length && !close.test(lines[i]); i++) body.push(lines[i]);

    if (!path) continue; // block with no file heading, e.g. the folder tree
    if (i >= lines.length) { console.log(`CUT OFF, skipped: ${path}`); break; }

    const target = resolve(root, path);
    if (target.startsWith(root + sep)) {
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, body.join('\n').trimEnd() + '\n');
      console.log('  ' + path);
      count++;
    }
    path = null;
  }
  console.log(`${part}: ${count} files written\n`);
}