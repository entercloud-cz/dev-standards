// The prototype-flow reference starters, copied into scratch repositories and run there.
// Nothing is written under skills/: the starters are only read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { REPO_ROOT, git, put, sh, tmp } from './helpers.mjs';

const REFS = join(REPO_ROOT, 'skills', 'prototype-flow', 'references');

function project() {
  const root = tmp('dsx-starters-');
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'config', 'user.email', 't@example.test');
  git(root, 'config', 'user.name', 'Tester');
  git(root, 'config', 'commit.gpgsign', 'false');
  put(root, 'src/index.html', '<html><body>product</body></html>');
  mkdirSync(join(root, 'prototype'));
  for (const f of ['cli.mjs', 'runtime.mjs']) copyFileSync(join(REFS, f), join(root, 'prototype', f));
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'init');
  return root;
}
const cli = (root, ...args) => sh(root, process.execPath, [join(root, 'prototype', 'cli.mjs'), ...args]);
const setManifest = (root, slug, patch) => {
  const f = join(root, 'prototype', `${slug}.json`);
  writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, 'utf8')), ...patch }, null, 2));
};

test('remove refuses a claim that reaches outside the prototype directory through a symbolic link', () => {
  const root = project();
  assert.equal(cli(root, 'new', 'one', '--item', '1').status, 0);
  put(root, 'prototype-old/precious.txt', 'keep me');
  symlinkSync('../prototype-old', join(root, 'prototype', 'link'));
  setManifest(root, 'one', { files: ['prototype/link/precious.txt'] });
  const r = cli(root, 'remove', 'one');
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.ok(existsSync(join(root, 'prototype-old', 'precious.txt')));
  assert.ok(existsSync(join(root, 'prototype', 'one.json')));
});

test('check fails on a symbolic link in the prototype directory', () => {
  const root = project();
  cli(root, 'new', 'one', '--item', '1');
  symlinkSync('../src', join(root, 'prototype', 'link'));
  const r = cli(root, 'check');
  assert.equal(r.status, 1);
  assert.match(r.stdout, /symbolic link/);
});

test('remove deletes exactly what the manifest claims, and never the product file', () => {
  const root = project();
  cli(root, 'new', 'one', '--item', '1', '--shadow', 'src/index.html');
  put(root, 'prototype/pages/new.html', '<html></html>');
  put(root, 'prototype/fixtures/a.json', '{}');
  setManifest(root, 'one', { files: ['prototype/pages/new.html', 'prototype/fixtures/a.json'] });
  assert.equal(cli(root, 'check').status, 0);
  const r = cli(root, 'remove', 'one');
  assert.equal(r.status, 0, r.stderr);
  for (const p of ['prototype/pages', 'prototype/fixtures', 'prototype/index.html', 'prototype/one.json']) assert.ok(!existsSync(join(root, p)), p);
  for (const p of ['prototype', 'prototype/cli.mjs', 'prototype/runtime.mjs', 'src/index.html']) assert.ok(existsSync(join(root, p)), p);
});

const freePort = () => new Promise((res) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });

test('the runtime never serves its own files, whatever the case of the request', async () => {
  const root = project();
  cli(root, 'new', 'one', '--item', '1');
  put(root, 'prototype/fixtures/x.json', '{"a":1}');
  put(root, 'prototype/page.html', '<html><body>p</body></html>');
  setManifest(root, 'one', { files: ['prototype/fixtures/x.json', 'prototype/page.html'] });
  const port = await freePort();
  const child = spawn(process.execPath, [join(root, 'prototype', 'cli.mjs'), 'serve', '--port', String(port)], { cwd: root, stdio: 'ignore' });
  try {
    let up = false;
    for (let i = 0; i < 50 && !up; i++) { try { up = (await fetch(`http://localhost:${port}/__stub__`)).ok; } catch { await new Promise((r) => setTimeout(r, 100)); } }
    assert.ok(up, 'the runtime did not start');
    const get = async (p) => (await fetch(`http://localhost:${port}${p}`)).status;
    assert.equal(await get('/page.html'), 200);
    for (const p of ['/cli.mjs', '/CLI.MJS', '/Runtime.mjs', '/one.json', '/ONE.JSON', '/fixtures/x.json', '/Fixtures/x.json']) assert.equal(await get(p), 404, p);
  } finally { child.kill(); }
});

// The `target` step of the hosted workflow, run as bash with the events' environment.
const targetScript = () => {
  const lines = readFileSync(join(REFS, 'hosted-workflow.yml'), 'utf8').split('\n');
  const i = lines.findIndex((l) => l.includes('id: name'));
  const start = lines.findIndex((l, n) => n > i && /^\s+run: \|\s*$/.test(l));
  const indent = lines[start + 1].match(/^ */)[0].length;
  const body = [];
  for (let n = start + 1; n < lines.length && (lines[n] === '' || lines[n].startsWith(' '.repeat(indent))); n++) body.push(lines[n].slice(indent));
  return body.join('\n');
};
function runTarget(env) {
  const out = join(tmp('dsx-out-'), 'out');
  writeFileSync(out, '');
  const r = sh(process.cwd(), 'bash', ['-c', targetScript()], {
    env: { PATH: process.env.PATH, GITHUB_OUTPUT: out, GITHUB_REPOSITORY: 'o/r', GH_TOKEN: 'x', DEFAULT_BRANCH: 'main', REF_TYPE: 'branch', DELETED: '', BEFORE: '', AFTER: 'abc',
      BRANCH_PREFIX: 'proto/', MASTER_SLUG: 'master', ADDRESS_TEMPLATE: 'https://{slug}.example.test', MASTER_ADDRESS: '', MASTER_PATHS: '^prototype/', SLUG_PATTERN: '^[a-z0-9][a-z0-9-]{0,22}[a-z0-9]$', ...env },
  });
  return { ...r, outputs: readFileSync(out, 'utf8') };
}

test('a branch that takes the master prototype\'s slug is refused on push and is nothing on delete', () => {
  const push = runTarget({ EVENT: 'push', BRANCH: 'proto/master' });
  assert.equal(push.status, 1);
  assert.match(push.stdout, /master prototype's slug/);
  assert.doesNotMatch(push.outputs, /deploy=true/);
  const del = runTarget({ EVENT: 'delete', BRANCH: 'proto/master' });
  assert.equal(del.status, 0);
  assert.match(del.outputs, /remove=false/);
  assert.match(runTarget({ EVENT: 'push', BRANCH: 'proto/ok-one' }).outputs, /deploy=true/);
});
