import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cli, HOSTED, stubGh, tmp } from './helpers.mjs';

const read = (dir) => JSON.parse(readFileSync(join(dir, '.dev-standards.json'), 'utf8'));
const write = (dir, m) => writeFileSync(join(dir, '.dev-standards.json'), JSON.stringify(m, null, 2) + '\n');

test('install adds no prototypeFlow; update keeps prototypeFlow, issueFlow and any other project key, in order', () => {
  const dir = tmp('dsx-proj-');
  let r = cli(dir, ['install']);
  assert.equal(r.status, 0, r.stderr);
  const first = read(dir);
  assert.equal('prototypeFlow' in first, false, 'opt-in: never added');
  assert.ok(first.issueFlow);

  const m = read(dir);
  m.issueFlow = { ...m.issueFlow, repo: 'acme/widgets', owners: { a: 'someone' } };
  m.prototypeFlow = JSON.parse(JSON.stringify(HOSTED));
  m.zCustom = { nested: [1, 2, { three: 3 }], flag: true };
  write(dir, m);
  const before = read(dir);

  r = cli(dir, ['update']);
  assert.equal(r.status, 0, r.stderr);
  const after = read(dir);
  assert.deepEqual(after.prototypeFlow, before.prototypeFlow);
  assert.deepEqual(after.issueFlow, before.issueFlow);
  assert.deepEqual(after.zCustom, before.zCustom);
  assert.deepEqual(Object.keys(after), ['$comment', 'source', 'version', 'installedAt', 'vendored', 'issueFlow', 'prototypeFlow', 'zCustom']);
  assert.match(after.$comment, /prototypeFlow/);
  assert.ok('scripts/prototype-links.mjs' in after.vendored);
});

test('update on a manifest without issueFlow does not invent a placeholder over a project\'s keys', () => {
  const dir = tmp('dsx-proj-');
  cli(dir, ['install']);
  const m = read(dir);
  delete m.issueFlow;
  m.custom = 1;
  write(dir, m);
  cli(dir, ['update']);
  const after = read(dir);
  assert.equal(after.custom, 1);
  assert.equal(after.issueFlow.repo, 'ORG/REPO', 'the first-install default still applies when there is none');
});

test('check: no block says nothing about it and passes; well-formed passes; malformed fails naming the key', () => {
  const stub = stubGh([]);
  const dir = tmp('dsx-proj-');
  cli(dir, ['install']);

  let r = cli(dir, ['check'], stub.env);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!/prototypeFlow/.test(r.stdout + r.stderr));

  const m = read(dir);
  m.prototypeFlow = HOSTED;
  write(dir, m);
  r = cli(dir, ['check'], stub.env);
  assert.equal(r.status, 0, r.stderr);

  m.prototypeFlow = { mode: 'hosted', hosted: { url: 'https://x.test/' }, dir: 3 };
  write(dir, m);
  r = cli(dir, ['check'], stub.env);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /prototypeFlow\.dir must be a string/);
  assert.match(r.stderr, /prototypeFlow\.hosted\.url.*\{slug\}/);
  assert.deepEqual(stub.calls(), [], 'check asked gh nothing');
});

test('check still fails on drift first, and a malformed block does not hide it', () => {
  const dir = tmp('dsx-proj-');
  cli(dir, ['install']);
  writeFileSync(join(dir, 'scripts', 'prototype-links.mjs'), '// edited\n');
  const r = cli(dir, ['check']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /MODIFIED scripts\/prototype-links\.mjs/);
});

test('list: the payload gains the script, as one scripts/ unit with its lib', () => {
  const r = cli(tmp(), ['list']);
  assert.ok(r.stdout.includes('  scripts/prototype-links.mjs'));
  assert.ok(r.stdout.includes('  scripts/lib/config.mjs'));
  assert.ok(!/^\s+test\//m.test(r.stdout), 'tests are not vendored');
});

test('init prints the opt-in step and writes no prototypeFlow block', () => {
  const dir = tmp('dsx-proj-');
  const r = cli(dir, ['init']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /prototype flow is opt-in.*prototypeFlow.*Prototype conventions/s);
  assert.equal('prototypeFlow' in read(dir), false);
});

test('check names a malformed dir the same way the script does', () => {
  const dir = tmp('dsx-proj-');
  cli(dir, ['install']);
  const m = read(dir);
  m.prototypeFlow = { mode: 'local', dir: '../out' };
  write(dir, m);
  const r = cli(dir, ['check']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /prototypeFlow\.dir must not contain "\.\."/);
});

test('update treats issueFlow: null as absent and restores the placeholder', () => {
  const dir = tmp('dsx-proj-');
  cli(dir, ['install']);
  const m = read(dir);
  m.issueFlow = null;
  write(dir, m);
  cli(dir, ['update']);
  assert.equal(read(dir).issueFlow.repo, 'ORG/REPO');
});
