import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Keep the helper path independent of workspace layout. Resolve only this
// bundled argument, without interpolating a command or changing owner cwd.
const mediaCheck = fileURLToPath(new URL('../../scripts/check-media-instance.py', import.meta.url));

function platformValue(value, platform = process.platform) {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return value;
  if (Object.hasOwn(value, platform)) return value[platform];
  if (Object.hasOwn(value, 'default')) return value.default;
  return undefined;
}

async function exists(filePath) {
  try { await fs.access(filePath); return true; } catch { return false; }
}

function truncate(value, limit = 600) {
  const normalized = String(value ?? '').trim().replace(/\s+/g, ' ');
  return normalized.length <= limit ? normalized : `${normalized.slice(0, limit - 1)}…`;
}

// Qualification is a report about one owner repository. Never resolve its
// file or working-directory checks through traversal or a symlink to a sibling.
async function repositoryPath(source, relative) {
  if (typeof relative !== 'string' || !relative.trim() || path.isAbsolute(relative)) return null;
  const root = await fs.realpath(source.path).catch(() => null);
  if (!root) return null;
  const candidate = await fs.realpath(path.resolve(source.path, relative)).catch(() => null);
  if (!candidate) return null;
  const rest = path.relative(root, candidate);
  return rest === '' || (rest !== '..' && !rest.startsWith(`..${path.sep}`) && !path.isAbsolute(rest))
    ? candidate : null;
}

async function commandCheck(source, check) {
  const command = platformValue(check.command);
  const args = platformValue(check.args) ?? [];
  if (typeof command !== 'string' || !command.trim()) {
    return { id: String(check.id), state: 'failed', reason: 'command unsupported on this platform' };
  }
  if (!Array.isArray(args)) return { id: String(check.id), state: 'failed', reason: 'command args must be an array' };
  const cwd = await repositoryPath(source, check.cwd ?? '.');
  if (!cwd) return { id: String(check.id), state: 'failed', reason: 'working directory missing or outside source repository' };
  if (!((await fs.stat(cwd).catch(() => null))?.isDirectory())) {
    return { id: String(check.id), state: 'failed', reason: 'working directory is not a directory' };
  }

  return await new Promise((resolve) => {
    const argv = args.map((arg) => arg === 'koali-script:check-media-instance.py' ? mediaCheck : String(arg));
    const includeOutput = check.includeOutput !== false;
    const child = spawn(command, argv, {
      cwd,
      env: { ...process.env, ...(check.env ?? {}) },
      stdio: includeOutput ? ['ignore', 'pipe', 'pipe'] : 'ignore',
      shell: process.platform === 'win32' && /\.(?:cmd|bat)$/i.test(command),
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr?.on('data', (chunk) => { stderr += chunk.toString(); });
    const timeoutMs = Math.max(250, Number(check.timeoutMs ?? 15000));
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch {}
      resolve({ id: String(check.id), state: 'failed', reason: `timeout after ${timeoutMs}ms` });
    }, timeoutMs);
    child.once('error', (error) => {
      clearTimeout(timer);
      resolve({ id: String(check.id), state: 'failed', reason: includeOutput ? truncate(error.message) : 'qualification command could not start' });
    });
    child.once('exit', (code, signal) => {
      clearTimeout(timer);
      const output = truncate(stdout || stderr);
      if (code === 0) resolve({ id: String(check.id), state: 'ready', ...(output ? { detail: output } : {}) });
      else resolve({ id: String(check.id), state: 'failed', reason: truncate(output || `exit ${signal ?? code ?? 'unknown'}`) });
    });
  });
}

async function runCheck(source, check) {
  if (!check?.id) return { id: 'invalid', state: 'failed', reason: 'qualification check id is required' };
  if (check.kind === 'file') {
    const target = await repositoryPath(source, check.path);
    const ready = Boolean(target);
    return { id: String(check.id), state: ready ? 'ready' : 'failed', ...(ready ? {} : { reason: `missing or unsafe repository path: ${check.path ?? 'path'}` }) };
  }
  if (check.kind === 'command') return commandCheck(source, check);
  return { id: String(check.id), state: 'failed', reason: `unsupported qualification kind: ${check.kind ?? 'unknown'}` };
}

export async function qualifySource(source) {
  if (source.referenceOnly) {
    return {
      state: 'reference',
      reason: source.found ? 'reference only; no runtime qualification executed' : 'reference only; repository intentionally not bundled into Koali',
      checks: [],
    };
  }
  if (!source.found || !source.path) return { state: 'missing', reason: source.reason ?? 'repository not found', checks: [] };
  const checks = source.qualification?.checks ?? [];
  if (!Array.isArray(checks) || checks.length === 0) return { state: 'linked', reason: 'repository linked; no executable qualification declared', checks: [] };
  const results = [];
  for (const check of checks) results.push(await runCheck(source, check));
  const failed = results.filter((item) => item.state !== 'ready');
  return failed.length === 0
    ? { state: 'ready', reason: `${results.length} qualification check(s) passed`, checks: results }
    : { state: 'degraded', reason: failed.map((item) => `${item.id}: ${item.reason ?? item.state}`).join('; '), checks: results };
}

export async function qualifySources(discovery) {
  const states = new Map();
  for (const source of discovery.sources ?? []) states.set(source.id, await qualifySource(source));
  return states;
}
