import { test } from 'node:test';
import assert from 'node:assert/strict';
import { git, HOSTED, LOCAL, makeRepo, manifest, put, script, stubGh } from './helpers.mjs';

const rows = (root, args = [], env) => {
  const r = script(root, ['status', '--json', ...args], { env });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
};

test('rows are sorted oldest first with ages from created', () => {
  const root = makeRepo({ prototypeFlow: LOCAL, files: {
    'prototype/new.json': manifest({ slug: 'new', item: 2, created: new Date().toISOString().slice(0, 10), files: [] }),
    'prototype/old.json': manifest({ slug: 'old', item: 1, created: '2020-01-01', files: [] }),
    'prototype/mid.json': manifest({ slug: 'mid', item: 3, created: '2024-01-01', files: [] }),
  } });
  const r = rows(root);
  assert.deepEqual(r.map((x) => x.slug), ['old', 'mid', 'new']);
  assert.ok(r[0].ageDays > r[1].ageDays);
  assert.equal(r[2].ageDays, 0);
  const human = script(root, ['status']).stdout;
  assert.match(human, /^slug\s+title\s+owner\s+item\s+age\s+flags/);
  assert.ok(human.indexOf('old') < human.indexOf('mid'));
});

test('a stale shadow is flagged; an unchanged one is not; a gone product file is its own flag', () => {
  const root = makeRepo({ prototypeFlow: LOCAL, files: {
    'src/fresh.mjs': 'one\n', 'src/moves.mjs': 'two\n', 'src/vanishes.mjs': 'three\n', 'prototype/commands/x.mjs': 'x',
  } });
  const id = (p) => git(root, 'hash-object', p);
  put(root, 'prototype/p.json', manifest({ slug: 'p', files: ['prototype/commands/x.mjs'],
    shadows: { 'src/fresh.mjs': id('src/fresh.mjs'), 'src/moves.mjs': id('src/moves.mjs'), 'src/vanishes.mjs': id('src/vanishes.mjs') } }));
  put(root, 'src/moves.mjs', 'two, changed\n');
  git(root, 'rm', '-q', '-f', 'src/vanishes.mjs');
  const [row] = rows(root);
  assert.deepEqual(row.flags.sort(), ['gone', 'stale']);
  assert.deepEqual(row.details.stale, ['src/moves.mjs']);
  assert.deepEqual(row.details.gone, ['src/vanishes.mjs']);
  assert.match(script(root, ['status']).stdout, /p: stale shadow: src\/moves\.mjs/);
});

test('shadowsUnder: keys relative to a product directory are read from there and reported from the root', () => {
  const root = makeRepo({ prototypeFlow: { ...LOCAL, shadowsUnder: 'web' }, files: {
    'web/list.html': 'one\n', 'web/gone.html': 'two\n', 'prototype/web/list.html': 'copy\n', 'list.html': 'a decoy at the root\n',
  } });
  const id = (p) => git(root, 'hash-object', p);
  put(root, 'prototype/p.json', manifest({ slug: 'p', files: [], shadows: { 'list.html': id('web/list.html'), 'gone.html': id('web/gone.html') } }));
  assert.deepEqual(rows(root)[0].flags, [], 'unchanged: the key is read under web/, not at the root');
  put(root, 'web/list.html', 'one, changed\n');
  git(root, 'rm', '-q', '-f', 'web/gone.html');
  const [row] = rows(root);
  assert.deepEqual(row.flags.sort(), ['gone', 'stale']);
  assert.deepEqual(row.details.stale, ['web/list.html']);
  assert.deepEqual(row.details.gone, ['web/gone.html']);
});

test('a claimed file that does not exist is flagged missing', () => {
  const root = makeRepo({ prototypeFlow: LOCAL, files: { 'prototype/m.json': manifest({ slug: 'm', files: ['prototype/nope.mjs'] }) } });
  const [row] = rows(root);
  assert.deepEqual(row.flags, ['missing']);
  assert.deepEqual(row.details.missing, ['prototype/nope.mjs']);
});

test('an unreadable manifest is listed, never thrown', () => {
  const { owner, ...noOwner } = manifest({ slug: 'noowner' });
  const root = makeRepo({ prototypeFlow: LOCAL, files: {
    'prototype/broken.json': '{ not json', 'prototype/noowner.json': noOwner, 'prototype/ok.json': manifest({ slug: 'ok', files: [] }),
  } });
  const r = rows(root);
  assert.equal(r.length, 3);
  const bad = r.filter((x) => x.flags.includes('unreadable'));
  assert.deepEqual(bad.map((x) => x.slug).sort(), ['broken', 'noowner']);
  assert.match(bad.find((x) => x.slug === 'noowner').details.reason, /owner/);
  assert.equal(r.at(-1).flags[0], 'unreadable', 'unreadable rows sort last');
});

test('no manifests directory: an empty listing, exit 0', () => {
  const r = script(makeRepo({ prototypeFlow: LOCAL }), ['status']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /No prototypes/);
});

test('manifests directory is configurable and may differ from dir', () => {
  const root = makeRepo({ prototypeFlow: { ...LOCAL, dir: 'demo', manifests: 'demo/manifests' }, files: { 'demo/manifests/a.json': manifest({ slug: 'a', files: [] }) } });
  assert.equal(rows(root).length, 1);
});

test('offline status spawns no gh and works without issueFlow.repo', () => {
  const stub = stubGh([]);
  const root = makeRepo({ prototypeFlow: HOSTED, issueFlow: null, files: { 'prototype/a.json': manifest({ slug: 'a', files: [] }) } });
  const r = rows(root, [], stub.env);
  assert.equal(r[0].step, undefined);
  assert.equal(r[0].flags.includes('live'), false);
  assert.deepEqual(stub.calls(), []);
});

test('--online looks the step up through arbitrary step keys; no match is "-"', () => {
  const stub = stubGh([{ match: 'issue list', outs: [[
    { number: 1, labels: [{ name: 'lbl-serve' }] },
    { number: 2, labels: [{ name: 'lbl-cook' }, { name: 'lbl-serve' }] },
    { number: 3, labels: [{ name: 'unrelated' }] },
  ]] }]);
  const root = makeRepo({ prototypeFlow: { ...HOSTED, hosted: undefined, mode: 'local', steps: HOSTED.steps }, files: {
    'prototype/a.json': manifest({ slug: 'a', item: 1, created: '2020-01-01', files: [] }),
    'prototype/b.json': manifest({ slug: 'b', item: 2, created: '2020-01-02', files: [] }),
    'prototype/c.json': manifest({ slug: 'c', item: 3, created: '2020-01-03', files: [] }),
    'prototype/d.json': manifest({ slug: 'd', item: 4, created: '2020-01-04', files: [] }),
  } });
  const bySlug = Object.fromEntries(rows(root, ['--online'], stub.env).map((r) => [r.slug, r.step]));
  assert.deepEqual(bySlug, { a: 'serving', b: 'cooking', c: '-', d: '-' });
  assert.match(script(root, ['status', '--online'], { env: stub.env }).stdout, /step/);
  assert.ok(stub.calls().every((c) => c[0] === 'issue' && c.includes('-R') && c.includes('acme/widgets')));
});

test('--online without a reachable tracker marks steps "?" and still lists', () => {
  const stub = stubGh([{ match: 'issue list', outs: [{ __exit: 1, __err: 'no auth' }] }]);
  const root = makeRepo({ prototypeFlow: LOCAL, files: { 'prototype/a.json': manifest({ slug: 'a', files: [] }) } });
  const r = script(root, ['status', '--online', '--json'], { env: stub.env });
  assert.equal(r.status, 0);
  assert.equal(JSON.parse(r.stdout)[0].step, '?');
  assert.match(r.stderr, /could not read the tracker/);
});

test('--online, hosted: live when the prototype\'s branch exists on the remote', () => {
  const stub = stubGh([{ match: 'issue list', outs: [[]] }]);
  const root = makeRepo({ prototypeFlow: HOSTED, files: {
    'prototype/up.json': manifest({ slug: 'up', item: 1, files: [] }),
    'prototype/gone.json': manifest({ slug: 'gone', item: 2, files: [] }),
  } });
  const remote = makeRepo({});
  git(root, 'remote', 'add', 'origin', remote);
  git(remote, 'branch', 'proto/up');
  const r = Object.fromEntries(rows(root, ['--online'], stub.env).map((x) => [x.slug, x.flags]));
  assert.ok(r.up.includes('live'));
  assert.ok(!r.gone.includes('live'));
});

test('--online without a remote says live is unknown ("live?")', () => {
  const stub = stubGh([{ match: 'issue list', outs: [[]] }]);
  const root = makeRepo({ prototypeFlow: HOSTED, files: { 'prototype/a.json': manifest({ slug: 'a', files: [] }) } });
  assert.ok(rows(root, ['--online'], stub.env)[0].flags.includes('live?'));
});

test('status refuses a missing prototypeFlow by name', () => {
  const r = script(makeRepo({}), ['status']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /prototypeFlow is missing/);
});
