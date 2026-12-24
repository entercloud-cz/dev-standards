import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLinks, renderLinks, waitForDeploy, describeDeploy, whichPrototype } from '../scripts/prototype-links.mjs';
import { HOSTED, LOCAL, makeRepo, manifest, script, stubGh } from './helpers.mjs';

const repo = (flow, branch = 'proto/bulk-export') =>
  makeRepo({ prototypeFlow: flow, branch, files: { 'prototype/bulk-export.json': manifest() } });

test('links, hosted, human: every address on a clickable line', () => {
  const r = script(repo(HOSTED), ['links']);
  assert.equal(r.status, 0, r.stderr);
  for (const want of ['bulk-export', 'http://localhost:4321/bulk-export/', 'https://p.example.test/bulk-export/',
    'https://p.example.test/bulk-export/home', 'https://p.example.test/', 'https://github.com/acme/widgets/issues/123',
    'https://github.com/acme/widgets/pulls?q=is%3Apr%20head%3Aproto%2Fbulk-export', 'https://board.example.test/1']) {
    assert.ok(r.stdout.includes(want), `missing ${want} in\n${r.stdout}`);
  }
});

test('links --json, hosted', () => {
  const stub = stubGh([]);
  const r = script(repo(HOSTED), ['links', '--json'], { env: stub.env });
  const j = JSON.parse(r.stdout);
  assert.equal(j.kind, 'prefix');
  assert.equal(j.slug, 'bulk-export');
  assert.equal(j.item, 123);
  assert.equal(j.local, 'http://localhost:4321/bulk-export/');
  assert.equal(j.hosted, 'https://p.example.test/bulk-export/');
  assert.equal(j.entry, 'https://p.example.test/bulk-export/home');
  assert.equal(j.master, 'https://p.example.test/');
  assert.equal(j.itemUrl, 'https://github.com/acme/widgets/issues/123');
  assert.equal(j.board, 'https://board.example.test/1');
  assert.deepEqual(stub.calls(), [], 'offline links must not call gh');
});

test('links, local: only the local address, the item and the search', () => {
  const r = script(repo(LOCAL), ['links', '--json']);
  const j = JSON.parse(r.stdout);
  assert.equal(j.local, 'http://localhost:4321/');
  assert.equal(j.hosted, undefined);
  assert.equal(j.master, undefined);
  assert.ok(j.itemUrl.endsWith('/issues/123'));
});

test('links --branch names a branch; the item-number branch shows the same prototype', () => {
  const root = repo(HOSTED, 'main');
  const j = JSON.parse(script(root, ['links', '--branch', '123-add-export', '--json']).stdout);
  assert.equal(j.kind, 'item');
  assert.equal(j.slug, 'bulk-export');
  const none = JSON.parse(script(root, ['links', '--branch', 'unrelated', '--json']).stdout);
  assert.equal(none.kind, 'none');
  const master = JSON.parse(script(root, ['links', '--json']).stdout);
  assert.equal(master.kind, 'default');
  assert.equal(master.master, 'https://p.example.test/');
});

test('without issueFlow.repo, item and pull-request links are left out, nothing fails', () => {
  const root = makeRepo({ prototypeFlow: HOSTED, issueFlow: null, branch: 'proto/bulk-export', files: { 'prototype/bulk-export.json': manifest() } });
  const r = script(root, ['links', '--json']);
  assert.equal(r.status, 0, r.stderr);
  const j = JSON.parse(r.stdout);
  assert.equal(j.itemUrl, undefined);
  assert.equal(j.pullRequest, undefined);
  assert.ok(j.hosted);
});

test('links refuses a missing prototypeFlow by name; mode none says why', () => {
  let r = script(makeRepo({}), ['links']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /prototypeFlow is missing from \.dev-standards\.json/);
  r = script(makeRepo({ prototypeFlow: { mode: 'none', reason: 'only a library' } }), ['links']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /only a library/);
});

test('usage: no args exits 0, an unknown command exits non-zero', () => {
  const root = makeRepo({});
  const none = script(root, []);
  assert.equal(none.status, 0);
  assert.match(none.stdout, /Usage:.*prototype-links/);
  const bad = script(root, ['frobnicate']);
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /Usage:/);
});

// ── --wait through the stub ─────────────────────────────────────────────────
const RUN = (over = {}) => ({ databaseId: 77, status: 'completed', conclusion: 'success', url: 'https://github.com/acme/widgets/actions/runs/77', ...over });

test('links --wait asks gh about runs and pull requests without -R (the tracker is not the code repository)', () => {
  const stub = stubGh([{ match: 'run list', outs: [[RUN()]] }, { match: 'pr list', outs: [[]] }]);
  script(repo(HOSTED), ['links', '--wait'], { env: stub.env });
  const calls = stub.calls();
  assert.ok(calls.length >= 2);
  assert.ok(calls.every((c) => !c.includes('-R')), JSON.stringify(calls));
});

test('master prototype: only what the project states, never an invented slug', () => {
  const noMaster = { ...HOSTED, hosted: { url: HOSTED.hosted.url, workflow: 'deploy.yml' } };
  let r = script(repo(noMaster, 'main'), ['links']);
  assert.match(r.stdout, /no master address — state prototypeFlow\.hosted\.master/);
  assert.ok(!r.stdout.includes('localhost:4321/master'));
  let j = JSON.parse(script(repo(noMaster, 'main'), ['links', '--json']).stdout);
  assert.equal(j.local, undefined, 'a localUrl with {slug} has no master address');
  assert.equal(j.noMaster, true);
  j = JSON.parse(script(repo(HOSTED, 'main'), ['links', '--json']).stdout);
  assert.equal(j.master, 'https://p.example.test/');
  assert.equal(j.noMaster, undefined);
  j = JSON.parse(script(repo(LOCAL, 'main'), ['links', '--json']).stdout);
  assert.equal(j.local, 'http://localhost:4321/');
});

test('an ambiguous branch name says which candidates and what decides', () => {
  const root = makeRepo({ prototypeFlow: HOSTED, branch: 'main', files: { 'prototype/a.json': manifest({ slug: 'a', item: 1, files: [] }), 'prototype/b.json': manifest({ slug: 'b', item: 2, files: [] }) } });
  const r = script(root, ['links', '--branch', '1-x/2-y']);
  assert.match(r.stdout, /more than one prototype \(a, b\).*--branch/);
});

test('links: --branch must have a value, unknown arguments are errors', () => {
  const root = repo(HOSTED);
  let r = script(root, ['links', '--branch', '--json']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /--branch needs a value/);
  r = script(root, ['links', '--jsno']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknown argument/);
  r = script(root, ['status', '--onlin']);
  assert.equal(r.status, 1);
});

test('a .dev-standards.json that does not parse is reported with its name', () => {
  const r = script(makeRepo({ raw: '{ nope' }), ['links']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /\.dev-standards\.json does not parse/);
});

test('links --wait: success prints deployed with the links and the real pull request', () => {
  const stub = stubGh([{ match: 'run list', outs: [[RUN()]] }, { match: 'pr list', outs: [[{ url: 'https://github.com/acme/widgets/pull/9' }]] }]);
  const r = script(repo(HOSTED), ['links', '--wait'], { env: stub.env });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^deployed/);
  assert.ok(r.stdout.includes('https://github.com/acme/widgets/pull/9'));
  const asked = stub.calls().map((c) => c.join(' '));
  assert.ok(asked.some((c) => c.startsWith('run list') && c.includes('--workflow deploy.yml') && c.includes('--branch proto/bulk-export') && c.includes('--json')), asked.join('\n'));
});

test('links --wait: a failed run names the failing job and step and exits non-zero', () => {
  const stub = stubGh([
    { match: 'run list', outs: [[RUN({ conclusion: 'failure' })]] },
    { match: 'run view', outs: [{ jobs: [{ name: 'lint', conclusion: 'success', steps: [] },
      { name: 'publish', conclusion: 'failure', steps: [{ name: 'Checkout', conclusion: 'success' }, { name: 'Upload site', conclusion: 'failure' }] }] }] },
  ]);
  const r = script(repo(HOSTED), ['links', '--wait'], { env: stub.env });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /job "publish", step "Upload site"/);
  assert.ok(r.stdout.includes('actions/runs/77'));
});

test('links --wait: no run found says so and exits non-zero (no sleeping)', () => {
  const stub = stubGh([{ match: 'run list', outs: [[]] }]);
  const r = script(repo(HOSTED), ['links', '--wait'], { env: stub.env });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /No run of deploy\.yml found/);
});

test('links --wait in local mode: nothing to wait for, links printed, gh never asked', () => {
  const stub = stubGh([]);
  const r = script(repo(LOCAL), ['links', '--wait'], { env: stub.env });
  assert.equal(r.status, 0);
  assert.match(r.stderr, /no deploy to wait for/);
  assert.ok(r.stdout.includes('http://localhost:4321/'));
  assert.deepEqual(stub.calls(), []);
});

test('links --wait on a branch that does not deploy exits non-zero', () => {
  const r = script(repo(HOSTED, 'fix-typo'), ['links', '--wait'], { env: stubGh([]).env });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Nothing to wait for/);
});

// ── waitForDeploy, injected ─────────────────────────────────────────────────
function fakeGh(sequence) {
  const calls = [];
  const queue = [...sequence];
  const gh = (args) => {
    calls.push(args);
    if (args[0] === 'run' && args[1] === 'list') return queue.length > 1 ? queue.shift() : queue[0];
    if (args[0] === 'run' && args[1] === 'view') return { jobs: [{ name: 'j', conclusion: 'failure', steps: [{ name: 's', conclusion: 'failure' }] }] };
    throw new Error('unexpected ' + args.join(' '));
  };
  return { gh, calls };
}
const clock = () => { let t = 0; const sleeps = []; return { now: () => t, sleep: async (ms) => { sleeps.push(ms); t += ms; }, sleeps }; };
const base = { repo: 'acme/widgets', branch: 'b', workflow: 'w.yml' };

test('waitForDeploy polls through queued and in-progress to success, with bounded growing intervals', async () => {
  const { gh } = fakeGh([[RUN({ status: 'queued', conclusion: null })], [RUN({ status: 'in_progress', conclusion: null })], [RUN()]]);
  const c = clock();
  const r = await waitForDeploy({ ...base, gh, ...c, intervalMs: 1000, maxIntervalMs: 1500 });
  assert.equal(r.state, 'deployed');
  assert.deepEqual(c.sleeps, [1000, 1500]);
});

test('waitForDeploy times out when the run never completes', async () => {
  const { gh } = fakeGh([[RUN({ status: 'in_progress', conclusion: null })]]);
  const c = clock();
  const r = await waitForDeploy({ ...base, gh, ...c, timeoutMs: 20000, intervalMs: 5000, maxIntervalMs: 5000 });
  assert.equal(r.state, 'timeout');
  assert.ok(r.run);
  assert.ok(c.sleeps.length >= 3 && c.sleeps.every((s) => s <= 5000));
});

test('waitForDeploy: failure carries the failing step', async () => {
  const { gh } = fakeGh([[RUN({ conclusion: 'failure' })]]);
  const r = await waitForDeploy({ ...base, gh, ...clock() });
  assert.deepEqual(r.failing, { job: 'j', step: 's' });
});

test('waitForDeploy: a run for an older commit is not the deploy; it waits out the grace then gives up', async () => {
  const { gh } = fakeGh([[RUN({ headSha: 'old' })]]);
  const c = clock();
  const r = await waitForDeploy({ ...base, gh, ...c, expectedSha: 'new', staleGraceMs: 10000, intervalMs: 5000 });
  assert.equal(r.state, 'norun');
  assert.ok(c.sleeps.length >= 1);
});

test('waitForDeploy: the pushed commit\'s run appears after a stale one', async () => {
  const { gh } = fakeGh([[RUN({ headSha: 'old' })], [RUN({ headSha: 'new' })]]);
  const r = await waitForDeploy({ ...base, gh, ...clock(), expectedSha: 'new' });
  assert.equal(r.state, 'deployed');
});

test('waitForDeploy: an empty list is norun at once, or after the grace when one is given', async () => {
  let c = clock();
  assert.equal((await waitForDeploy({ ...base, gh: fakeGh([[]]).gh, ...c })).state, 'norun');
  assert.deepEqual(c.sleeps, []);
  c = clock();
  const r = await waitForDeploy({ ...base, gh: fakeGh([[], [RUN()]]).gh, ...c, emptyGraceMs: 30000 });
  assert.equal(r.state, 'deployed');
  assert.equal(c.sleeps.length, 1);
});

test('describeDeploy covers each state', () => {
  const cfg = { repo: 'acme/widgets', hosted: { workflow: 'w.yml' } };
  const links = { hosted: 'https://h/' };
  const d = (result) => describeDeploy(result, { links, cfg, branch: 'b' });
  assert.match(d({ state: 'deployed' }), /Deployed b/);
  assert.match(d({ state: 'failed', run: { url: 'u' }, failing: { job: 'J', step: 'S' } }), /job "J", step "S"/);
  assert.match(d({ state: 'timeout', run: null }), /Actions tab/);
  assert.match(d({ state: 'norun' }), /No run of w\.yml/);
});

test('buildLinks and renderLinks are pure', () => {
  const cfg = { mode: 'local', localUrl: 'http://l/{slug}', hosted: null, repo: null, board: null };
  const which = whichPrototype('proto/x', { cfg: { branchPrefix: 'proto/' }, manifests: [], defaultBranch: 'main' });
  const l = buildLinks({ cfg, branch: 'proto/x', which });
  assert.equal(l.local, 'http://l/x');
  assert.match(renderLinks(l), /local\s+http:\/\/l\/x/);
});

test('links name the command that runs the prototype, where the project states one', () => {
  const which = { kind: 'prefix', slug: 'x', manifest: null };
  const stated = buildLinks({ cfg: { mode: 'local', localUrl: null, hosted: null, repo: null, board: null, commands: { serve: 'node x.mjs data.csv' } }, branch: 'proto/x', which });
  assert.equal(stated.run, 'node x.mjs data.csv');
  assert.match(renderLinks(stated), /^ {2}run\s+node x\.mjs data\.csv$/m);
  const silent = buildLinks({ cfg: { mode: 'local', localUrl: 'http://l/', hosted: null, repo: null, board: null, commands: {} }, branch: 'proto/x', which });
  assert.equal(silent.run, undefined);
  assert.doesNotMatch(renderLinks(silent), /run/);
});

test('the pull request is looked for in the code repository, which origin names — not in the tracker', async () => {
  const { codeRepoFrom } = await import('../scripts/prototype-links.mjs');
  assert.equal(codeRepoFrom('git@github.com:acme/widgets.git'), 'acme/widgets');
  assert.equal(codeRepoFrom('https://github.com/acme/widgets'), 'acme/widgets');
  assert.equal(codeRepoFrom('https://github.com/acme/widgets.git/'), 'acme/widgets');
  assert.equal(codeRepoFrom('https://git.example.test/acme/widgets.git'), null);
  assert.equal(codeRepoFrom(''), null);
  const cfg = { mode: 'local', repo: 'acme/tracker', codeRepo: 'acme/widgets', localUrl: null, hosted: null, board: null };
  const l = buildLinks({ cfg, branch: 'proto/x', which: { kind: 'prefix', slug: 'x', manifest: { title: 'X', item: 3 } } });
  assert.match(l.itemUrl, /acme\/tracker\/issues\/3$/);
  assert.match(l.pullRequest, /github\.com\/acme\/widgets\/pulls\?q=/);
});

test('links --wait: when gh cannot be asked the addresses are still printed and the result is called unknown', () => {
  const stub = stubGh([{ match: 'run list', outs: [{ __exit: 4, __err: 'To get started with GitHub CLI, please run:  gh auth login' }] }]);
  const r = script(repo(HOSTED), ['links', '--wait'], { env: stub.env });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /could not be followed \(.*gh auth login.*\) — its result is not known/);
  assert.ok(r.stdout.includes('https://p.example.test/bulk-export/'), r.stdout);
});
