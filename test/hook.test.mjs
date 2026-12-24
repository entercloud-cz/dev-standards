import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { git, hook, HOSTED, LOCAL, makeRepo, manifest, put, script, stubGh, tmp } from './helpers.mjs';

const proto = (flow = HOSTED, branch = 'proto/bulk-export', files = {}) =>
  makeRepo({ prototypeFlow: flow, branch, files: { 'prototype/bulk-export.json': manifest(), ...files } });

const assertContext = (r, event) => {
  assert.equal(r.code, 0);
  assert.equal(r.parsed.hookSpecificOutput.hookEventName, event);
  assert.equal(typeof r.parsed.hookSpecificOutput.additionalContext, 'string');
  assert.deepEqual(Object.keys(r.parsed), ['hookSpecificOutput']);
  assert.ok(r.context.split('\n').length <= 12, 'context stays short');
};
const silent = (r) => { assert.equal(r.code, 0); assert.equal(r.out, ''); };

// ── silence ─────────────────────────────────────────────────────────────────
test('every event is silent and exits 0 without config, with mode none, with a malformed block, and for unknown events', () => {
  const cases = {
    noConfigFile: makeRepo({ raw: null }),
    noBlock: makeRepo({}),
    none: makeRepo({ prototypeFlow: { mode: 'none', reason: 'library' }, branch: 'proto/x' }),
    malformed: makeRepo({ prototypeFlow: { mode: 'hosted' }, branch: 'proto/x' }),
    garbageJson: makeRepo({ raw: '{ nope' }),
  };
  for (const [name, root] of Object.entries(cases)) {
    for (const event of ['SessionStart', 'PostToolUse', 'UserPromptSubmit', 'Stop']) {
      const r = hook(root, event, { tool_name: 'Bash', tool_input: { command: 'git push' } });
      assert.equal(r.out, '', `${name}/${event}`);
      assert.equal(r.code, 0);
    }
  }
  silent(hook(proto(), 'Frobnicate'));
  silent(hook(proto(), undefined));
});

test('invalid stdin and a non-repository are silent, exit 0', async () => {
  const { script } = await import('./helpers.mjs');
  const root = proto();
  const r = script(root, ['--hook', 'SessionStart'], { input: 'not json' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
  const outside = tmp();
  const r2 = script(root, ['--hook', 'SessionStart'], { input: JSON.stringify({ cwd: outside }) });
  assert.equal(r2.status, 0);
  assert.equal(r2.stdout, '');
});

// ── SessionStart ────────────────────────────────────────────────────────────
test('SessionStart on a prototype branch: which, item, addresses, stale shadows, the closing-links sentence', () => {
  const root = makeRepo({ prototypeFlow: HOSTED, files: { 'src/a.mjs': 'a\n' } });
  put(root, 'prototype/bulk-export.json', manifest({ shadows: { 'src/a.mjs': 'deadbeef' } }));
  git(root, 'checkout', '-q', '-b', 'proto/bulk-export');
  const r = hook(root, 'SessionStart', { source: 'startup' });
  assertContext(r, 'SessionStart');
  for (const want of ['"bulk-export"', 'Bulk export', '#123', 'https://p.example.test/bulk-export/', 'http://localhost:4321/bulk-export/', '  run: node proto.mjs serve', 'src/a.mjs', 'ends with these links']) {
    assert.ok(r.context.includes(want), `missing ${want}:\n${r.context}`);
  }
});

test('a manifest that is there but cannot be read is named with its reason — never called "no manifest yet"', () => {
  // The shape a project had before it adopted the standard's field names: `issue`, no `files`.
  const old = { slug: 'bulk-export', title: 'Bulk export', issue: 123, owner: 'someone', created: '2026-01-15', pages: ['x.html'], shadows: {} };
  const root = makeRepo({ prototypeFlow: HOSTED, branch: 'proto/bulk-export', files: { 'prototype/bulk-export.json': old } });
  const r = hook(root, 'SessionStart', { source: 'startup' });
  assertContext(r, 'SessionStart');
  assert.ok(r.context.includes('prototype/bulk-export.json cannot be read'), r.context);
  assert.ok(r.context.includes('missing or invalid field: item'), r.context);
  assert.ok(!r.context.includes('no manifest yet'), r.context);
  const l = script(root, ['links']);
  assert.equal(l.status, 0);
  assert.match(l.stdout, /its manifest prototype\/bulk-export\.json cannot be read — missing or invalid field: item/);
  // and a branch with no manifest at all still says so
  const bare = makeRepo({ prototypeFlow: HOSTED, branch: 'proto/new-thing' });
  assert.ok(hook(bare, 'SessionStart', { source: 'startup' }).context.includes('no manifest yet'));
});

test('shadowsUnder: session start names the stale product file from the root and finds its overlay copy', () => {
  const root = makeRepo({ prototypeFlow: { ...HOSTED, shadowsUnder: 'web' }, branch: '123-add-export',
    files: { 'web/list.html': 'x\n', 'prototype/web/list.html': 'copy\n', 'prototype/commands/export.mjs': 'e' } });
  put(root, 'prototype/bulk-export.json', manifest({ shadows: { 'list.html': 'abc' } }));
  const r = hook(root, 'SessionStart', { source: 'startup' });
  assertContext(r, 'SessionStart');
  assert.ok(r.context.includes('Stale shadows (the product file changed since the copy): web/list.html.'), r.context);
  assert.ok(r.context.includes('prototype/web/list.html'), r.context);
});

test('SessionStart on the implementing branch lists what the change deletes and the remove command', () => {
  const root = makeRepo({ prototypeFlow: HOSTED, branch: '123-add-export', files: { 'src/commands/list.mjs': 'x\n', 'prototype/commands/list.mjs': 'x\n', 'prototype/commands/export.mjs': 'e' } });
  put(root, 'prototype/bulk-export.json', manifest({ shadows: { 'src/commands/list.mjs': 'abc' } }));
  const r = hook(root, 'SessionStart');
  assertContext(r, 'SessionStart');
  assert.ok(r.context.includes('prototype/commands/export.mjs'));
  assert.ok(r.context.includes('prototype/commands/list.mjs'), 'the overlay copy of a shadow');
  assert.ok(r.context.includes('node proto.mjs remove'));
  assert.ok(!r.context.split('\n').at(-1).includes('src/commands/list.mjs'), 'never the product file in the deletion list');
  assert.match(r.context, /named for item #123.*If this branch implements the item/s, 'conditional, in hosted mode too');
});

test('SessionStart is silent on the default branch and on unrelated branches', () => {
  silent(hook(proto(HOSTED, 'main'), 'SessionStart'));
  silent(hook(proto(HOSTED, 'fix-typo'), 'SessionStart'));
});

// ── PostToolUse / Bash ──────────────────────────────────────────────────────
const push = (command) => ({ tool_name: 'Bash', tool_input: { command } });

test('git push, local mode: the links', () => {
  const r = hook(proto(LOCAL), 'PostToolUse', push('cd x && git push origin proto/bulk-export'));
  assertContext(r, 'PostToolUse');
  assert.ok(r.context.includes('http://localhost:4321/'));
});

test('a command that merely mentions git push is silent and asks gh nothing', () => {
  const stub = stubGh([]);
  for (const c of ['echo "git push"', 'git commit -m "git push later"', 'gitpush', 'git status']) silent(hook(proto(HOSTED), 'PostToolUse', push(c), stub.env));
  assert.deepEqual(stub.calls(), []);
});

test('git push, hosted: follows the deploy and reports it', () => {
  const stub = stubGh([{ match: 'run list', outs: [[{ databaseId: 5, status: 'completed', conclusion: 'success', url: 'https://x/runs/5' }]] }]);
  const r = hook(proto(HOSTED), 'PostToolUse', push('git push'), stub.env);
  assertContext(r, 'PostToolUse');
  assert.match(r.context, /^Deployed proto\/bulk-export/);
  assert.ok(r.context.includes('https://p.example.test/bulk-export/'));
});

test('git push, hosted, failed deploy: names the failing step', () => {
  const stub = stubGh([
    { match: 'run list', outs: [[{ databaseId: 5, status: 'completed', conclusion: 'failure', url: 'https://x/runs/5' }]] },
    { match: 'run view', outs: [{ jobs: [{ name: 'publish', conclusion: 'failure', steps: [{ name: 'Upload', conclusion: 'failure' }] }] }] },
  ]);
  const r = hook(proto(HOSTED), 'PostToolUse', push('git push'), stub.env);
  assertContext(r, 'PostToolUse');
  assert.match(r.context, /failed at job "publish", step "Upload"/);
});

test('git push, hosted, gh broken: the addresses arrive, the result is called unknown, exit 0', () => {
  const stub = stubGh([{ match: 'run list', outs: [{ __exit: 1, __err: 'boom' }] }]);
  const r = hook(proto(HOSTED), 'PostToolUse', push('git push'), stub.env);
  assert.equal(r.code, 0);
  const text = r.parsed.hookSpecificOutput.additionalContext;
  assert.match(text, /could not be followed \(boom\) — its result is not known/);
  assert.ok(text.includes('https://p.example.test/bulk-export/'), text);
});

test('git push on a branch that is not a prototype (hosted): silent, no gh', () => {
  const stub = stubGh([]);
  silent(hook(proto(HOSTED, 'fix-typo'), 'PostToolUse', push('git push'), stub.env));
  silent(hook(proto(HOSTED, '123-add-export'), 'PostToolUse', push('git push'), stub.env));
  assert.deepEqual(stub.calls(), []);
});

// ── PostToolUse / Edit|Write ────────────────────────────────────────────────
const edit = (root, file, extra = {}) => ({ tool_name: 'Edit', tool_input: { file_path: file.startsWith('/') ? file : join(root, file) }, ...extra });

test('an edit outside the prototype directory on a prototype branch warns once per session', () => {
  const root = proto();
  const first = hook(root, 'PostToolUse', edit(root, 'src/app.mjs'));
  assertContext(first, 'PostToolUse');
  assert.match(first.context, /prototype branch proto\/bulk-export.*src\/app\.mjs.*a warning, not a refusal/s);
  silent(hook(root, 'PostToolUse', edit(root, 'src/other.mjs')));
  assertContext(hook(root, 'PostToolUse', edit(root, 'src/app.mjs', { session_id: 's2' })), 'PostToolUse');
});

test('Write is classified the same way; relative paths resolve against the repository', () => {
  const root = proto();
  const r = hook(root, 'PostToolUse', { tool_name: 'Write', tool_input: { file_path: 'src/new.mjs' } });
  assertContext(r, 'PostToolUse');
});

test('an edit inside the directory on a prototype branch, or outside the repository, is silent', () => {
  const root = proto();
  silent(hook(root, 'PostToolUse', edit(root, 'prototype/commands/export.mjs')));
  silent(hook(root, 'PostToolUse', edit(root, '/etc/hosts', { session_id: 's9' })));
});

test('an edit inside the directory warns, in hosted mode, only on a branch that is neither prototype, default nor named for an item', () => {
  const inside = 'prototype/commands/export.mjs';
  const other = proto(HOSTED, 'fix-typo');
  assertContext(hook(other, 'PostToolUse', edit(other, inside)), 'PostToolUse');
  const main = proto(HOSTED, 'main');
  silent(hook(main, 'PostToolUse', edit(main, inside)));
  const implementing = proto(HOSTED, '123-add-export');
  silent(hook(implementing, 'PostToolUse', edit(implementing, inside)));
  silent(hook(other, 'PostToolUse', edit(other, 'src/app.mjs', { session_id: 's3' })));
});

test('the hook state lives in the git directory and nothing is left in scripts/', () => {
  const root = proto();
  const before = readdirSync(join(root, 'scripts')).sort();
  hook(root, 'PostToolUse', edit(root, 'src/app.mjs'));
  assert.ok(existsSync(join(root, '.git', 'prototype-links', 'state.json')));
  assert.deepEqual(readdirSync(join(root, 'scripts')).sort(), before);
  assert.equal(git(root, 'status', '--porcelain'), '', 'the work tree is untouched');
});

// ── UserPromptSubmit ────────────────────────────────────────────────────────
function withRemote(flow, branch = 'proto/bulk-export') {
  const root = proto(flow, branch);
  const bare = tmp('dsx-bare-');
  git(bare, 'init', '-q', '--bare');
  git(root, 'remote', 'add', 'origin', bare);
  git(root, 'push', '-q', '-u', 'origin', branch);
  return root;
}
const commit = (root, name) => { put(root, name, name); git(root, 'add', name); git(root, 'commit', '-q', '-m', name); git(root, 'push', '-q'); };

test('UserPromptSubmit: first sight records and is silent; a moved upstream speaks once with the follow command', () => {
  const root = withRemote(HOSTED);
  silent(hook(root, 'UserPromptSubmit', { prompt: 'hi' }));
  silent(hook(root, 'UserPromptSubmit', { prompt: 'again' }));
  commit(root, 'a.txt');
  const r = hook(root, 'UserPromptSubmit', { prompt: 'next' });
  assertContext(r, 'UserPromptSubmit');
  assert.ok(r.context.includes('was pushed'));
  assert.ok(r.context.includes('https://p.example.test/bulk-export/'));
  assert.ok(r.context.includes('node scripts/prototype-links.mjs links --wait'));
  silent(hook(root, 'UserPromptSubmit', { prompt: 'and again' }));
});

test('UserPromptSubmit, local mode: links without a deploy to follow; no gh involved', () => {
  const stub = stubGh([]);
  const root = withRemote(LOCAL);
  silent(hook(root, 'UserPromptSubmit', {}, stub.env));
  commit(root, 'b.txt');
  const r = hook(root, 'UserPromptSubmit', {}, stub.env);
  assertContext(r, 'UserPromptSubmit');
  assert.ok(!r.context.includes('--wait'));
  assert.deepEqual(stub.calls(), []);
});

test('UserPromptSubmit: the default branch speaks in hosted mode only; unrelated branches never', () => {
  const hosted = withRemote(HOSTED, 'main');
  silent(hook(hosted, 'UserPromptSubmit'));
  commit(hosted, 'c.txt');
  assertContext(hook(hosted, 'UserPromptSubmit'), 'UserPromptSubmit');
  const local = withRemote(LOCAL, 'main');
  silent(hook(local, 'UserPromptSubmit'));
  commit(local, 'c.txt');
  silent(hook(local, 'UserPromptSubmit'));
  const other = withRemote(HOSTED, 'fix-typo');
  silent(hook(other, 'UserPromptSubmit'));
  commit(other, 'd.txt');
  silent(hook(other, 'UserPromptSubmit'));
});

test('UserPromptSubmit without an upstream is silent', () => silent(hook(proto(), 'UserPromptSubmit')));

// ── Stop ────────────────────────────────────────────────────────────────────
const stopInput = (over = {}) => ({ stop_hook_active: false, last_assistant_message: 'Done.', ...over });
const touch = (root, sid = 's1') => hook(root, 'PostToolUse', edit(root, 'prototype/commands/export.mjs', { session_id: sid }));

test('Stop after a turn that touched prototype files, closing message without the address: block with the links, once', () => {
  const root = proto();
  touch(root);
  const r = hook(root, 'Stop', stopInput());
  assert.equal(r.code, 0);
  assert.deepEqual(Object.keys(r.parsed), ['decision', 'reason']);
  assert.equal(r.parsed.decision, 'block');
  assert.ok(r.parsed.reason.includes('https://p.example.test/bulk-export/'));
  assert.ok(r.parsed.reason.includes('node proto.mjs serve'));
  silent(hook(root, 'Stop', stopInput()));
});

test('Stop: nothing without the marker, with stop_hook_active (which also clears it), or when the message has an address', () => {
  const root = proto();
  silent(hook(root, 'Stop', stopInput()));
  touch(root);
  silent(hook(root, 'Stop', stopInput({ stop_hook_active: true })));
  silent(hook(root, 'Stop', stopInput()));
  touch(root);
  silent(hook(root, 'Stop', stopInput({ last_assistant_message: 'See https://p.example.test/bulk-export/ now' })));
  silent(hook(root, 'Stop', stopInput()));
  touch(root);
  silent(hook(root, 'Stop', stopInput({ last_assistant_message: 'Run `node proto.mjs serve`' })));
});

test('Stop: the marker is per session', () => {
  const root = proto();
  touch(root, 'a');
  silent(hook(root, 'Stop', stopInput({ session_id: 'b' })));
  assert.equal(hook(root, 'Stop', stopInput({ session_id: 'a' })).parsed.decision, 'block');
});

test('Stop: a turn that touched files outside the prototype directory does not demand links', () => {
  const root = proto();
  hook(root, 'PostToolUse', edit(root, 'src/app.mjs'));
  silent(hook(root, 'Stop', stopInput()));
});

test('a corrupt state file is replaced, never fatal', () => {
  const root = proto();
  hook(root, 'PostToolUse', edit(root, 'src/app.mjs'));
  writeFileSync(join(root, '.git', 'prototype-links', 'state.json'), '{{{');
  assertContext(hook(root, 'PostToolUse', edit(root, 'src/app.mjs')), 'PostToolUse');
  assert.doesNotThrow(() => JSON.parse(readFileSync(join(root, '.git', 'prototype-links', 'state.json'), 'utf8')));
});

// ── review fixes ────────────────────────────────────────────────────────────
test('branches that merely contain a number never resolve to the item\'s prototype', () => {
  for (const b of ['release-2026-12-123', 'docs/adr-123', 'dependabot/npm_and_yarn/foo-123.2.0', 'fix/9-follow-up-to-123']) {
    silent(hook(proto(HOSTED, b), 'SessionStart'));
  }
});

test('a branch named for two prototypes is silent in hooks', () => {
  const root = proto(HOSTED, '123-a/5-b', { 'prototype/other.json': manifest({ slug: 'other', item: 5, files: [] }) });
  silent(hook(root, 'SessionStart'));
  silent(hook(root, 'PostToolUse', edit(root, 'src/x.mjs')));
});

test('SessionStart, item-named branch in local mode: where it is, owner, age, address, serve command, then the conditional deletion', () => {
  const root = makeRepo({ prototypeFlow: LOCAL, branch: '123-add-export', files: { 'prototype/commands/export.mjs': 'e' } });
  put(root, 'prototype/bulk-export.json', manifest({ created: new Date(Date.now() - 12 * 86400000).toISOString().slice(0, 10) }));
  const r = hook(root, 'SessionStart');
  assertContext(r, 'SessionStart');
  const lines = r.context.split('\n');
  assert.match(lines[0], /named for item #123, which has the prototype "bulk-export" — Bulk export \(owner someone, 12 days old\)\.$/);
  assert.ok(lines.includes('  local: http://localhost:4321/'));
  assert.ok(lines.includes('  run: node proto.mjs serve'));
  assert.match(lines.at(-2), /^If this branch implements the item, the implementing change deletes the prototype's files \(remove with: node proto.mjs remove, slug bulk-export\):$/);
  assert.equal(lines.at(-1), '  prototype/commands/export.mjs');
});

test('SessionStart, prefix branch: owner and age are there', () => {
  const root = proto(HOSTED, 'proto/bulk-export', { 'prototype/bulk-export.json': manifest({ created: '2026-01-15' }) });
  const r = hook(root, 'SessionStart');
  assert.match(r.context, /owner someone, \d+ days old/);
});

test('a long file list is capped by count and never cut mid-line', () => {
  const files = Array.from({ length: 30 }, (_, i) => `prototype/fixtures/some-rather-long-fixture-name-${i}.json`);
  const root = makeRepo({ prototypeFlow: LOCAL, branch: '123-x', files: {} });
  put(root, 'prototype/bulk-export.json', manifest({ files }));
  const r = hook(root, 'SessionStart');
  assert.match(r.context, /, \+22 more — see prototype\/bulk-export\.json$/);
  assert.ok(r.context.length <= 1500);
  assert.ok(r.context.includes('some-rather-long-fixture-name-7.json'));
  assert.ok(!r.context.includes('name-8.json'));
});

test('local mode: prototype files edited on an unrelated branch do not warn; hosted still does; product code on a prefix branch warns in both', () => {
  const inside = 'prototype/commands/export.mjs';
  const local = proto(LOCAL, 'fix-typo');
  silent(hook(local, 'PostToolUse', edit(local, inside)));
  const localPrefix = proto(LOCAL, 'proto/bulk-export');
  assertContext(hook(localPrefix, 'PostToolUse', edit(localPrefix, 'src/app.mjs')), 'PostToolUse');
  const item = proto(LOCAL, '123-add-export');
  silent(hook(item, 'PostToolUse', edit(item, 'src/app.mjs')));
});

test('a push by Claude is not announced again by the next prompt', () => {
  const root = withRemote(LOCAL);
  silent(hook(root, 'UserPromptSubmit'));
  put(root, 'p.txt', 'p');
  git(root, 'add', 'p.txt');
  git(root, 'commit', '-q', '-m', 'p');
  git(root, 'push', '-q');
  assertContext(hook(root, 'PostToolUse', push('git push')), 'PostToolUse');
  silent(hook(root, 'UserPromptSubmit'));
});

test('hosted without hosted.workflow: a push says the links instead of nothing', () => {
  const flow = { ...HOSTED, hosted: { url: HOSTED.hosted.url } };
  const r = hook(proto(flow), 'PostToolUse', push('git push'));
  assertContext(r, 'PostToolUse');
  assert.ok(r.context.startsWith('Pushed proto/bulk-export.'));
  assert.ok(r.context.includes('https://p.example.test/bulk-export/'));
});

test('pushes that deploy nothing are silent and ask gh nothing', () => {
  const stub = stubGh([]);
  for (const c of ['git push --dry-run', 'git push origin --delete proto/bulk-export', 'git push origin :proto/bulk-export', 'git push --tags']) {
    silent(hook(proto(HOSTED), 'PostToolUse', push(c), stub.env));
    silent(hook(proto(LOCAL), 'PostToolUse', push(c)));
  }
  assert.deepEqual(stub.calls(), []);
});

test('Stop: a trailing slash in the message does not matter', () => {
  const root = proto();
  touch(root);
  silent(hook(root, 'Stop', stopInput({ last_assistant_message: 'It is at https://p.example.test/bulk-export (live)' })));
});

test('Stop: silent when the manifest is gone, and on an item-named branch no hosted address is demanded', () => {
  const gone = makeRepo({ prototypeFlow: HOSTED, branch: '123-add-export', files: { 'prototype/x.mjs': 'x', 'prototype/bulk-export.json': manifest({ files: ['prototype/x.mjs'] }) } });
  hook(gone, 'PostToolUse', edit(gone, 'prototype/x.mjs'));
  unlinkSync(join(gone, 'prototype/bulk-export.json')); // the implementing change has just removed the prototype
  silent(hook(gone, 'Stop', stopInput()));

  const item = proto(HOSTED, '123-add-export');
  hook(item, 'PostToolUse', edit(item, 'prototype/commands/export.mjs'));
  const r = hook(item, 'Stop', stopInput());
  assert.equal(r.parsed.decision, 'block');
  assert.ok(!r.parsed.reason.includes('https://p.example.test/bulk-export/'), 'hosted address not demanded');
  assert.ok(r.parsed.reason.includes('http://localhost:4321/bulk-export/'));
  hook(item, 'PostToolUse', edit(item, 'prototype/commands/export.mjs'));
  silent(hook(item, 'Stop', stopInput({ last_assistant_message: 'run node proto.mjs serve' })));
});

test('the state file is written atomically: no temp file is left behind', () => {
  const root = proto();
  hook(root, 'PostToolUse', edit(root, 'src/app.mjs'));
  assert.deepEqual(readdirSync(join(root, '.git', 'prototype-links')), ['state.json']);
});
