import { test } from 'node:test';
import assert from 'node:assert/strict';
import { whichPrototype, isGitPush, isDeployingPush, manifestProblem, ageDays, stepOf } from '../scripts/prototype-links.mjs';

const cfg = { branchPrefix: 'proto/' };
const manifests = [{ slug: 'bulk-export', item: 123 }, { slug: 'other', item: 7 }];
const which = (b, defaultBranch = 'main') => whichPrototype(b, { cfg, manifests, defaultBranch });

test('a prefixed branch is the prototype named by the rest', () => {
  assert.deepEqual(which('proto/bulk-export'), { kind: 'prefix', slug: 'bulk-export', manifest: manifests[0] });
  const unknown = which('proto/not-yet');
  assert.equal(unknown.kind, 'prefix');
  assert.equal(unknown.manifest, null);
});

test('the bare prefix is not a prototype', () => assert.equal(which('proto/').kind, 'none'));

test('a branch named for the item by its LEADING token is that prototype', () => {
  for (const b of ['123-add-export', 'fix/123-top', 'feature/123_top', '123', 'a/b/123-x']) {
    assert.equal(which(b).kind, 'item', b);
    assert.equal(which(b).slug, 'bulk-export', b);
  }
  assert.equal(which('7-thing').slug, 'other');
});

test('the number anywhere else is not the item: dates, versions, other items', () => {
  for (const b of ['v2-123x', 'x123', '1234-thing', 'a-1237', 'issue-123', 'release-2026-12-23', 'docs/adr-123',
    'dependabot/npm_and_yarn/foo-123.2.0', 'feature/x-123', '123x-thing']) assert.equal(which(b).kind, 'none', b);
  // item 7 is the leading token, 123 comes later: only 7 counts
  assert.equal(which('fix/7-follow-up-to-123').slug, 'other');
});

test('two prototypes named by one branch is no answer, with the candidates', () => {
  const w = which('7-x/123-y');
  assert.equal(w.kind, 'ambiguous');
  assert.deepEqual(w.candidates.sort(), ['bulk-export', 'other']);
  const twin = whichPrototype('123-x', { cfg, manifests: [...manifests, { slug: 'second', item: 123 }], defaultBranch: 'main' });
  assert.equal(twin.kind, 'ambiguous');
});

test('the default branch is the master prototype', () => assert.equal(which('main').kind, 'default'));
test('an unrelated branch is none', () => assert.equal(which('fix-typo').kind, 'none'));
test('detached HEAD is none', () => assert.equal(which('HEAD').kind, 'none'));

test('a push that deploys nothing is not announced as one', () => {
  for (const c of ['git push', 'git push origin b', 'git push -u origin b', 'git push origin HEAD:refs/heads/b']) assert.equal(isDeployingPush(c), true, c);
  for (const c of ['git push --dry-run', 'git push -n origin b', 'git push --delete origin b', 'git push -d origin b', 'git push origin :b',
    'git push --tags', 'git push origin --tags', 'echo git push', 'git status']) assert.equal(isDeployingPush(c), false, c);
  assert.equal(isDeployingPush('git push --tags origin b'), true, 'tags plus a branch still pushes the branch');
});

test('git push detection', () => {
  const yes = ['git push', 'git push origin b', 'cd x && git push origin b', 'make; git push', 'a | git push', 'x || git push -f',
    'git -C sub push', 'FOO=1 git push', 'git commit -m "x" && git push', 'echo hi\ngit push'];
  const no = ['echo "git push"', 'git commit -m "git push later"', 'gitpush', 'git pull', 'echo "a; git push"', "echo 'x && git push'",
    'git status', 'grep push file', '', undefined, 3];
  for (const c of yes) assert.equal(isGitPush(c), true, c);
  for (const c of no) assert.equal(isGitPush(c), false, String(c));
});

test('manifestProblem names the field', () => {
  const ok = { slug: 's', title: 't', item: 1, owner: 'o', created: '2026-01-01', files: [], shadows: {} };
  assert.equal(manifestProblem(ok), null);
  assert.equal(manifestProblem({ ...ok, item: '12' }), null);
  for (const k of ['slug', 'title', 'owner', 'created', 'item', 'files', 'shadows']) {
    const { [k]: _, ...rest } = ok;
    assert.match(manifestProblem(rest), new RegExp(k));
  }
  assert.match(manifestProblem({ ...ok, shadows: [] }), /shadows/);
  assert.match(manifestProblem(null), /object/);
});

test('ageDays', () => {
  const now = Date.parse('2026-01-25T12:00:00Z');
  assert.equal(ageDays('2026-01-15', now), 10);
  assert.equal(ageDays('2099-01-01', now), 0);
  assert.equal(ageDays('garbage', now), null);
});

test('stepOf looks labels up in the configured order and prints the key', () => {
  const steps = { first: 'l1', second: 'l2' };
  assert.equal(stepOf(steps, ['x', 'l2']), 'second');
  assert.equal(stepOf(steps, ['l1', 'l2']), 'first');
  assert.equal(stepOf(steps, ['x']), '-');
  assert.equal(stepOf(steps, undefined), '-');
  assert.equal(stepOf({}, ['l1']), '-');
});
