import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const component = 'src/components/shell/ModuleSelector.tsx';
const wormhole = '<a\n href="http://127.0.0.1:47653/" target="_blank" rel="noopener noreferrer">Wormhole</a>';

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'koali assets '));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  for (const folder of ['scripts', 'src/components/shell', 'interface', 'public', 'other']) {
    await fs.mkdir(path.join(root, folder), { recursive: true });
  }
  const command = path.join(root, 'scripts/check-no-remote-assets.mjs');
  await fs.copyFile(new URL('../scripts/check-no-remote-assets.mjs', import.meta.url), command);
  return async (file, source, expectedStatus) => {
    await fs.writeFile(path.join(root, file), source);
    const proc = spawnSync(process.execPath, [command], {
      cwd: path.join(root, 'other'), encoding: 'utf8', timeout: 15000,
    });
    if (proc.error) throw proc.error;
    assert.equal(proc.status, expectedStatus, proc.stderr);
    if (expectedStatus) assert.ok(proc.stderr.includes(file), proc.stderr);
    else assert.match(proc.stdout, /^PASS:/);
  };
}

test('local navigation and bundled assets are usable from a different working directory', async (t) => {
  const check = await fixture(t);
  await check(component, wormhole + '<img src="/assets/koali.svg" />', 0);
});

test('a local navigation never exempts runtime resources, even in the same component', async (t) => {
  const check = await fixture(t);
  await check(component, wormhole + '<img src="https://static.example.invalid/icon.svg" />', 1);
  await check(component, '<script src="http://127.0.0.1:47653/"></script>', 1);
  await check(component, wormhole.replace('47653', '47654'), 1);
  await check(component, wormhole.replace('rel="noopener noreferrer"', ''), 1);
});

test('the exception cannot be moved to other files and schema-like paths are scanned', async (t) => {
  const check = await fixture(t);
  await check('interface/other.html', wormhole, 1);
  await check('public/schema-theme.css', 'body { background: url("HTTPS://assets.example.invalid/bg.png") }', 1);
});
