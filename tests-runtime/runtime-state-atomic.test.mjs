import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { atomicWriteJson } from '../server/ecosystem/runtime-state.mjs';

async function fixture(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'koali-state-test-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const target = path.join(dir, 'state.json');
  await fs.writeFile(target, '{"generation":1}');
  return { dir, target };
}
const failure = code => Object.assign(new Error('simulated rename failure'), { code });

test('transient EPERM retries without removing the published state', async t => {
  const { dir, target } = await fixture(t);
  const rename = fs.rename.bind(fs);
  let attempts = 0;
  t.mock.method(fs, 'rename', async (from, to) => {
    assert.equal(to, target);
    if (++attempts <= 2) {
      assert.deepEqual(JSON.parse(await fs.readFile(target, 'utf8')), { generation: 1 });
      throw failure('EPERM');
    }
    return rename(from, to);
  });
  await atomicWriteJson(target, { generation: 2 });
  assert.equal(attempts, 3);
  assert.deepEqual(JSON.parse(await fs.readFile(target, 'utf8')), { generation: 2 });
  assert.deepEqual(await fs.readdir(dir), ['state.json']);
});

test('permanent EPERM is bounded, visible and preserves prior state', async t => {
  const { dir, target } = await fixture(t);
  const rename = t.mock.method(fs, 'rename', async () => { throw failure('EPERM'); });
  await assert.rejects(atomicWriteJson(target, { generation: 2 }), { code: 'EPERM' });
  assert.equal(rename.mock.callCount(), 6);
  assert.deepEqual(JSON.parse(await fs.readFile(target, 'utf8')), { generation: 1 });
  assert.deepEqual(await fs.readdir(dir), ['state.json']);
});

test('non-transient error is not retried', async t => {
  const { dir, target } = await fixture(t);
  const rename = t.mock.method(fs, 'rename', async () => { throw failure('ENOSPC'); });
  await assert.rejects(atomicWriteJson(target, { generation: 2 }), { code: 'ENOSPC' });
  assert.equal(rename.mock.callCount(), 1);
  assert.deepEqual(JSON.parse(await fs.readFile(target, 'utf8')), { generation: 1 });
  assert.deepEqual(await fs.readdir(dir), ['state.json']);
});

test('parallel writes have unique temporary names and publish whole JSON', async t => {
  const { dir, target } = await fixture(t);
  await Promise.all(Array.from({ length: 12 }, (_, generation) => atomicWriteJson(target, { generation, data: String(generation).repeat(1000) })));
  const value = JSON.parse(await fs.readFile(target, 'utf8'));
  assert.equal(value.generation, 11);
  assert.equal(value.data, String(value.generation).repeat(1000));
  assert.deepEqual(await fs.readdir(dir), ['state.json']);
});


test('same destination never overlaps rename even under deterministic contention', async t => {
  const { dir, target } = await fixture(t);
  const rename = fs.rename.bind(fs);
  const names = new Set();
  let active = 0;
  let peak = 0;
  const order = [];
  t.mock.method(fs, 'rename', async (from, to) => {
    assert.equal(to, target);
    names.add(from);
    peak = Math.max(peak, ++active);
    try {
      if (active > 1) throw failure('EPERM');
      await new Promise(resolve => setTimeout(resolve, 5));
      order.push(JSON.parse(await fs.readFile(from, 'utf8')).generation);
      await rename(from, to);
    } finally { active--; }
  });
  await Promise.all(Array.from({ length: 12 }, (_, generation) => atomicWriteJson(target, { generation })));
  assert.equal(peak, 1);
  assert.equal(names.size, 12);
  assert.deepEqual(order, Array.from({ length: 12 }, (_, i) => i));
  assert.deepEqual(JSON.parse(await fs.readFile(target, 'utf8')), { generation: 11 });
  assert.deepEqual(await fs.readdir(dir), ['state.json']);
});

test('failed publication rejects its own caller and releases the queue', async t => {
  const { dir, target } = await fixture(t);
  const rename = fs.rename.bind(fs);
  let failures = 0;
  t.mock.method(fs, 'rename', async (from, to) => {
    const value = JSON.parse(await fs.readFile(from, 'utf8'));
    if (value.generation === 2) { failures++; throw failure('EPERM'); }
    return rename(from, to);
  });
  const outcomes = await Promise.allSettled([
    atomicWriteJson(target, { generation: 2 }),
    atomicWriteJson(target, { generation: 3 }),
  ]);
  assert.equal(outcomes[0].status, 'rejected');
  assert.equal(outcomes[0].reason.code, 'EPERM');
  assert.equal(outcomes[1].status, 'fulfilled');
  assert.equal(failures, 6);
  assert.deepEqual(JSON.parse(await fs.readFile(target, 'utf8')), { generation: 3 });
  assert.deepEqual(await fs.readdir(dir), ['state.json']);
});

test('a blocked destination does not block other files', async t => {
  const { dir, target } = await fixture(t);
  const other = path.join(dir, 'other.json');
  const rename = fs.rename.bind(fs);
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let entered;
  const started = new Promise(resolve => { entered = resolve; });
  t.mock.method(fs, 'rename', async (from, to) => {
    if (to === target) { entered(); await gate; }
    return rename(from, to);
  });
  const first = atomicWriteJson(target, { generation: 2 });
  try {
    await started;
    // A global queue would deadlock; bound the observation and always release.
    const second = atomicWriteJson(other, { generation: 3 });
    let timer;
    try {
      await Promise.race([second, new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('independent destination blocked')), 2000);
      })]);
      assert.deepEqual(JSON.parse(await fs.readFile(other, 'utf8')), { generation: 3 });
      assert.deepEqual(JSON.parse(await fs.readFile(target, 'utf8')), { generation: 1 });
    } finally { clearTimeout(timer); release(); await second; }
  } finally { release(); await first; }
  assert.deepEqual((await fs.readdir(dir)).sort(), ['other.json', 'state.json']);
});
