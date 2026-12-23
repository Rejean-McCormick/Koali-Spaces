import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const bad = [];

function inspect(relative, text) {
  if (relative === 'src/components/shell/ModuleSelector.tsx') {
    // One user-activated Wormhole navigation. Keep scanning the rest of the
    // component, including any runtime resource pointing at the same origin.
    text = text.replace(
      /<a\s+href="http:\/\/127\.0\.0\.1:47653\/"\s+target="_blank"\s+rel="noopener noreferrer"(?=[\s>])/,
      '<a',
    );
  }
  if (/https?:\/\//i.test(text)) bad.push(relative);
}

function walk(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      walk(file);
    } else if (/\.(?:tsx?|jsx?|mjs|css|json|html)$/i.test(entry.name)) {
      inspect(path.relative(root, file).split(path.sep).join('/'), fs.readFileSync(file, 'utf8'));
    }
  }
}

for (const name of ['src', 'public', 'interface']) walk(path.join(root, name));
if (bad.length) {
  console.error('remote runtime URL references:', bad.sort());
  process.exitCode = 1;
} else {
  console.log('PASS: no public remote runtime asset references');
}
