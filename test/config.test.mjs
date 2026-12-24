import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePrototypeFlow, prototypeFlowConfig, issueFlowConfig } from '../scripts/lib/config.mjs';
import { HOSTED, LOCAL, makeRepo } from './helpers.mjs';

const has = (problems, text) => assert.ok(problems.some((p) => p.includes(text)), `expected a problem mentioning "${text}" in ${JSON.stringify(problems)}`);

test('well-formed blocks in each mode validate clean', () => {
  assert.deepEqual(validatePrototypeFlow(HOSTED), []);
  assert.deepEqual(validatePrototypeFlow(LOCAL), []);
  assert.deepEqual(validatePrototypeFlow({ mode: 'none', reason: 'a library, no screens' }), []);
});

test('unknown keys are tolerated', () => {
  assert.deepEqual(validatePrototypeFlow({ mode: 'local', somethingNew: { a: 1 } }), []);
});

test('block must be an object', () => {
  for (const bad of [null, 'hosted', 3, [], undefined]) has(validatePrototypeFlow(bad), 'must be an object');
});

test('mode must be one of the three', () => {
  has(validatePrototypeFlow({}), 'prototypeFlow.mode');
  has(validatePrototypeFlow({ mode: 'remote' }), 'prototypeFlow.mode');
});

test('none requires a non-empty reason', () => {
  has(validatePrototypeFlow({ mode: 'none' }), 'prototypeFlow.reason');
  has(validatePrototypeFlow({ mode: 'none', reason: '  ' }), 'prototypeFlow.reason');
});

test('hosted requires hosted.url containing {slug}', () => {
  has(validatePrototypeFlow({ mode: 'hosted' }), 'hosted.url');
  has(validatePrototypeFlow({ mode: 'hosted', hosted: {} }), 'hosted.url');
  has(validatePrototypeFlow({ mode: 'hosted', hosted: { url: 'https://x.test/' } }), '{slug}');
  has(validatePrototypeFlow({ mode: 'hosted', hosted: { url: 5 } }), 'hosted.url');
});

test('string keys are strings when present', () => {
  for (const k of ['dir', 'manifests', 'branchPrefix', 'localUrl', 'board', 'reason']) {
    has(validatePrototypeFlow({ mode: 'local', [k]: 5 }), `prototypeFlow.${k}`);
  }
});

test('commands and steps are objects of non-empty strings', () => {
  has(validatePrototypeFlow({ mode: 'local', commands: 'x' }), 'prototypeFlow.commands');
  has(validatePrototypeFlow({ mode: 'local', commands: { remove: '' } }), 'prototypeFlow.commands.remove');
  has(validatePrototypeFlow({ mode: 'local', steps: { a: 3 } }), 'prototypeFlow.steps.a');
  has(validatePrototypeFlow({ mode: 'local', steps: [] }), 'prototypeFlow.steps');
});

test('hosted is an object with string values', () => {
  has(validatePrototypeFlow({ mode: 'local', hosted: 'x' }), 'prototypeFlow.hosted');
  has(validatePrototypeFlow({ mode: 'local', hosted: { entry: 1 } }), 'prototypeFlow.hosted.entry');
});

test('prototypeFlowConfig refuses a missing block by name', () => {
  const root = makeRepo({});
  assert.throws(() => prototypeFlowConfig(root), /prototypeFlow is missing from \.dev-standards\.json — .*(Add|add)/);
});

test('prototypeFlowConfig refuses a missing config file', () => {
  const root = makeRepo({ raw: null });
  assert.throws(() => prototypeFlowConfig(root), /\.dev-standards\.json not found/);
});

test('prototypeFlowConfig refuses a malformed block with the validator sentences', () => {
  const root = makeRepo({ prototypeFlow: { mode: 'hosted', dir: 4 } });
  assert.throws(() => prototypeFlowConfig(root), (e) => /malformed/.test(e.message) && e.message.includes('prototypeFlow.dir') && e.message.includes('hosted.url'));
});

test('prototypeFlowConfig applies the conventional defaults only', () => {
  const root = makeRepo({ prototypeFlow: { mode: 'local' } });
  const c = prototypeFlowConfig(root);
  assert.equal(c.dir, 'prototype');
  assert.equal(c.manifests, 'prototype');
  assert.equal(c.branchPrefix, 'proto/');
  assert.deepEqual(c.steps, {});
  assert.deepEqual(c.commands, {});
  assert.equal(c.localUrl, null);
  assert.equal(c.hosted, null);
  assert.equal(c.repo, 'acme/widgets');
});

test('manifests follows dir; explicit values win; trailing slashes go', () => {
  let c = prototypeFlowConfig(makeRepo({ prototypeFlow: { mode: 'local', dir: 'demo/' } }));
  assert.equal(c.dir, 'demo');
  assert.equal(c.manifests, 'demo');
  c = prototypeFlowConfig(makeRepo({ prototypeFlow: { mode: 'local', dir: 'demo', manifests: 'demo/m', branchPrefix: 'p-' } }));
  assert.equal(c.manifests, 'demo/m');
  assert.equal(c.branchPrefix, 'p-');
});

test('a missing issueFlow.repo does not stop prototypeFlowConfig; repo is null', () => {
  const root = makeRepo({ prototypeFlow: { mode: 'local' }, issueFlow: null });
  assert.equal(prototypeFlowConfig(root).repo, null);
});

test('issueFlowConfig behaviour is unchanged: it still demands a repo', () => {
  const root = makeRepo({ prototypeFlow: { mode: 'local' }, issueFlow: null });
  assert.throws(() => issueFlowConfig(root), /issueFlow\.repo is required/);
});

test('dir and manifests: absolute paths and ".." are refused, with the key named', () => {
  for (const key of ['dir', 'manifests']) {
    has(validatePrototypeFlow({ mode: 'local', [key]: '/etc' }), `prototypeFlow.${key}`);
    has(validatePrototypeFlow({ mode: 'local', [key]: '../elsewhere' }), `prototypeFlow.${key}`);
    has(validatePrototypeFlow({ mode: 'local', [key]: 'a/../../b' }), '..');
  }
  assert.deepEqual(validatePrototypeFlow({ mode: 'local', dir: './prototype', manifests: 'a/b' }), []);
});

test('dir and manifests are normalised', () => {
  const c = prototypeFlowConfig(makeRepo({ prototypeFlow: { mode: 'local', dir: './demo//sub/', manifests: './demo/' } }));
  assert.equal(c.dir, 'demo/sub');
  assert.equal(c.manifests, 'demo');
});

test('shadowsUnder: absent means the repository root; stated, it is a relative path inside the repository, normalised', () => {
  assert.equal(prototypeFlowConfig(makeRepo({ prototypeFlow: { mode: 'local' } })).shadowsUnder, null);
  assert.equal(prototypeFlowConfig(makeRepo({ prototypeFlow: { mode: 'local', shadowsUnder: './web/' } })).shadowsUnder, 'web');
  has(validatePrototypeFlow({ mode: 'local', shadowsUnder: '/srv/web' }), 'prototypeFlow.shadowsUnder');
  has(validatePrototypeFlow({ mode: 'local', shadowsUnder: '../web' }), 'prototypeFlow.shadowsUnder');
  has(validatePrototypeFlow({ mode: 'local', shadowsUnder: 7 }), 'prototypeFlow.shadowsUnder must be a string');
});
