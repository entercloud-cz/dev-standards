// Shared fixtures for the tests: scratch repositories, a stub `gh`, process runners.
// Not a test file (no tests inside); `node --test test/` runs it and finds nothing.
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const BIN = join(REPO_ROOT, 'bin', 'dev-standards.mjs');
export const tmp = (prefix = 'dsx-') => mkdtempSync(join(tmpdir(), prefix));

export const sh = (cwd, cmd, args, opts = {}) => spawnSync(cmd, args, { cwd, encoding: 'utf8', ...opts });
export const git = (cwd, ...args) => {
  const r = sh(cwd, 'git', args);
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
};

export const HOSTED = {
  mode: 'hosted',
  commands: { new: 'node proto.mjs new', serve: 'node proto.mjs serve', remove: 'node proto.mjs remove' },
  localUrl: 'http://localhost:4321/{slug}/',
  hosted: { url: 'https://p.example.test/{slug}/', master: 'https://p.example.test/', entry: '/home', workflow: 'deploy.yml' },
  board: 'https://board.example.test/1',
  // deliberately NOT the org's step names — the script must only look labels up
  steps: { cooking: 'lbl-cook', serving: 'lbl-serve' },
};
export const LOCAL = { mode: 'local', localUrl: 'http://localhost:4321/', commands: { remove: 'node proto.mjs remove', serve: 'node proto.mjs serve' } };

export function manifest(over = {}) {
  return { slug: 'bulk-export', title: 'Bulk export', item: 123, owner: 'someone', created: '2026-01-15',
    files: ['prototype/commands/export.mjs'], shadows: {}, ...over };
}

/** A git repository with .dev-standards.json, the vendored scripts/, and optional files. Returns its path. */
export function makeRepo({ prototypeFlow, issueFlow = { repo: 'acme/widgets' }, files = {}, raw, branch = 'main' } = {}) {
  const root = tmp('dsx-repo-');
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'config', 'user.email', 't@example.test');
  git(root, 'config', 'user.name', 't');
  git(root, 'config', 'commit.gpgsign', 'false');
  const cfg = raw !== undefined ? raw : JSON.stringify({ ...(issueFlow ? { issueFlow } : {}), ...(prototypeFlow ? { prototypeFlow } : {}) }, null, 2);
  if (cfg !== null) writeFileSync(join(root, '.dev-standards.json'), cfg);
  cpSync(join(REPO_ROOT, 'scripts'), join(root, 'scripts'), { recursive: true });
  for (const [p, content] of Object.entries(files)) put(root, p, content);
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'init');
  if (branch !== 'main') git(root, 'checkout', '-q', '-b', branch);
  return root;
}

export function put(root, path, content) {
  const abs = join(root, path);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, typeof content === 'string' ? content : JSON.stringify(content, null, 2));
}

export const ORIGINAL_PATH = process.env.PATH;

/**
 * A stub `gh` first on PATH. `responses` = [{ match: 'run list', outs: [value|{__exit,__err}, …] }, …]:
 * the first entry whose `match` is a substring of the joined argv answers; successive calls walk
 * `outs`, the last one repeating. Every call is appended to gh.log (one JSON argv per line).
 */
export function stubGh(responses) {
  const dir = tmp('dsx-gh-');
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  writeFileSync(join(dir, 'resp.json'), JSON.stringify(responses));
  writeFileSync(join(bin, 'gh'), `#!/usr/bin/env node
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..');
const argv = process.argv.slice(2);
fs.appendFileSync(path.join(dir, 'gh.log'), JSON.stringify(argv) + '\\n');
const resp = JSON.parse(fs.readFileSync(path.join(dir, 'resp.json'), 'utf8'));
const line = argv.join(' ');
const i = resp.findIndex((r) => line.includes(r.match));
if (i < 0) { console.error('stub gh: no canned response for: ' + line); process.exit(1); }
const cf = path.join(dir, 'counters.json');
const counters = fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf, 'utf8')) : {};
const n = counters[i] || 0;
counters[i] = n + 1;
fs.writeFileSync(cf, JSON.stringify(counters));
const out = resp[i].outs[Math.min(n, resp[i].outs.length - 1)];
if (out && out.__exit) { console.error(out.__err || 'failed'); process.exit(out.__exit); }
console.log(typeof out === 'string' ? out : JSON.stringify(out));
`);
  chmodSync(join(bin, 'gh'), 0o755);
  return {
    bin,
    env: { ...process.env, PATH: `${bin}:${ORIGINAL_PATH}` },
    calls: () => (existsSync(join(dir, 'gh.log')) ? readFileSync(join(dir, 'gh.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []),
  };
}

/** Run the repository's vendored copy of the script inside a scratch repo. */
export function script(root, args, { input, env } = {}) {
  return sh(root, process.execPath, [join(root, 'scripts', 'prototype-links.mjs'), ...args], { input, env: env || process.env });
}

/** Run a hook: returns { code, out, parsed } and asserts the stdout contract. */
export function hook(root, event, input = {}, env) {
  const r = script(root, ['--hook', event], { input: JSON.stringify({ cwd: root, session_id: 's1', ...input }), env });
  const out = r.stdout;
  let parsed = null;
  if (out !== '') {
    if (!out.endsWith('\n') || out.slice(0, -1).includes('\n')) throw new Error(`hook stdout is not exactly one line: ${JSON.stringify(out)}`);
    parsed = JSON.parse(out);
  }
  return { code: r.status, out, parsed, stderr: r.stderr, context: parsed?.hookSpecificOutput?.additionalContext };
}

export const cli = (cwd, args, env) => sh(cwd, process.execPath, [BIN, ...args], { env: env || process.env });
