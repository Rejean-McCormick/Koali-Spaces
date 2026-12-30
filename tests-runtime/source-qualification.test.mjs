import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { qualifySource } from '../server/ecosystem/source-qualification.mjs';

test('missing reference-only sources remain references and never block bootstrap qualification', async () => {
  const result = await qualifySource({
    id: 'kristal_framework',
    referenceOnly: true,
    found: false,
    path: null,
    reason: 'repository not found',
  });
  assert.equal(result.state, 'reference');
  assert.match(result.reason, /reference only/i);
  assert.equal(result.checks.length, 0);
});


test('source qualification prevents ../ files outside the owner repo', async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'koali-source-scope-'));
  try {
    const owner = path.join(base, 'owner');
    await fs.mkdir(owner);
    await fs.writeFile(path.join(base, 'sibling.txt'), 'not owner evidence');
    const result = await qualifySource({found: true, path: owner, qualification: {checks: [
      {id: 'escaped', kind: 'file', path: '../sibling.txt'},
    ]}});
    assert.equal(result.state, 'degraded');
    assert.equal(result.checks[0].state, 'failed');
  } finally { await fs.rm(base, {recursive: true, force: true}); }
});

test('source qualification rejects symlink escape and absolute files', async (t) => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'koali-source-link-'));
  try {
    const owner = path.join(base, 'owner');
    await fs.mkdir(owner);
    await fs.writeFile(path.join(base, 'sibling.txt'), 'not owner evidence');
    try { await fs.symlink(path.join(base, 'sibling.txt'), path.join(owner, 'linked.txt')); }
    catch (error) { if (['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) return t.skip('symlinks not available'); throw error; }
    const result = await qualifySource({found: true, path: owner, qualification: {checks: [
      {id: 'linked', kind: 'file', path: 'linked.txt'},
      {id: 'absolute', kind: 'file', path: path.join(base, 'sibling.txt')},
    ]}});
    assert.equal(result.state, 'degraded');
    assert.deepEqual(result.checks.map(c => c.state), ['failed', 'failed']);
  } finally { await fs.rm(base, {recursive: true, force: true}); }
});

test('source qualification refuses command cwd outside owner before spawning', async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'koali-source-cwd-'));
  try {
    const owner = path.join(base, 'owner');
    await fs.mkdir(owner);
    const result = await qualifySource({found: true, path: owner, qualification: {checks: [
      {id: 'escaped-cwd', kind: 'command', cwd: '..', command: 'not-a-real-executable'},
    ]}});
    assert.equal(result.state, 'degraded');
    assert.match(result.checks[0].reason, /outside source repository/);
  } finally { await fs.rm(base, {recursive: true, force: true}); }
});

test('valid relative source checks still succeed', async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'koali-source-good-'));
  try {
    await fs.writeFile(path.join(base, 'manifest.json'), '{}');
    const result = await qualifySource({found: true, path: base, qualification: {checks: [
      {id: 'manifest', kind: 'file', path: 'manifest.json'},
    ]}});
    assert.equal(result.state, 'ready');
  } finally { await fs.rm(base, {recursive: true, force: true}); }
});

test('a status-only source check keeps private command output out of the status projection', async () => {
  const result = await qualifySource({
    found: true,
    path: process.cwd(),
    qualification: { checks: [
      {
        id: 'public-status',
        kind: 'command',
        command: process.execPath,
        args: ['-e', 'console.error(process.cwd()); process.exit(1);'],
        includeOutput: false,
      },
    ] },
  });
  assert.equal(result.state, 'degraded');
  assert.deepEqual(result.checks, [{ id: 'public-status', state: 'failed', reason: 'exit 1' }]);
});

test('the Worlds pinned identity check always requests strict qualification', async () => {
  const catalog = JSON.parse(await fs.readFile(new URL('../config/ecosystem.catalog.json', import.meta.url)));
  const source = catalog.sources.find((item) => item.id === 'konnaxion_worlds');
  const check = source.qualification.checks.find((item) => item.id === 'pinned-identity');
  assert.deepEqual(check.args, ['../Konnaxion/scripts/check_worlds_dependency.py', '.', '--qualification']);
  const bootstrap = await fs.readFile(new URL('../scripts/bootstrap-koali.ps1', import.meta.url), 'utf8');
  assert.match(bootstrap, /Invoke-Native \$python @\(\$checker,\$WorldsRepo,'--qualification'\)/);
});

test('the active SQLite probe resolves the same bundled checker from an unrelated workspace', async () => {
  const catalog = JSON.parse(await fs.readFile(new URL('../config/ecosystem.catalog.json', import.meta.url)));
  const source = catalog.sources.find((item) => item.id === 'koa_mediatheque_blank_instance');
  const check = source.qualification.checks.find((item) => item.id === 'sqlite-schema');
  assert.deepEqual(check.args, ['-B', 'koali-script:check-media-instance.py', '01_DB/koa_mediatheque.sqlite']);
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'koali media check '));
  try {
    const result = await qualifySource({
      found: true, path: base, qualification: { checks: [{
        ...check, command: process.execPath,
        args: ['-e', "require('node:fs').accessSync(process.argv[1]);", check.args[1]],
      }] },
    });
    assert.equal(result.state, 'ready', result.reason);
  } finally { await fs.rm(base, { recursive: true, force: true }); }
});

test('bootstrap validates inherited settings before local overrides and database writes', async () => {
  const script = await fs.readFile(new URL('../scripts/bootstrap-koali.ps1', import.meta.url), 'utf8');
  const guard = script.indexOf("Invoke-Native $python @('-I','-B',$profileCheck)");
  const local = script.indexOf("$env:DJANGO_SETTINGS_MODULE = 'config.settings.local'");
  const isolated = script.indexOf('Set-KoaliKonnaxionTestEnvironment');
  const branch = script.indexOf('if ($PrepareKonnaxion) {', isolated);
  const gated = script.indexOf("$profileCheck,'--prepare',$packVersion");
  const health = script.indexOf('Invoke-Native $python @($koaliTargetHealth)');
  assert.ok(guard > 0 && guard < local && local < isolated && isolated < branch && branch < gated && gated < health);
  assert.doesNotMatch(script, /'migrate'|'worlds_apply_universe'|'--promote'/);
  const launcher = await fs.readFile(new URL('../launcher/koali_launcher.py', import.meta.url), 'utf8');
  assert.doesNotMatch(launcher, /-PrepareKonnaxion/i);
});
