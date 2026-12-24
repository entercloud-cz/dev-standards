// Invariant 5 and "the one rule": nothing under scripts/ may carry the org's or a project's
// vocabulary. A grep that also matches comments would fail on honest explanations, and a grep
// that cannot fail proves nothing — so this strips comments, then is itself tested against a
// sample that must be caught.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { REPO_ROOT } from './helpers.mjs';

/** Source without comments. Line comments are recognised only after whitespace or at the start of a line, so `https://…` survives. */
export function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}(),])\/\/.*$/gm, '$1');
}

const STEPS = ['plan', 'prototype', 'implementation-plan', 'implementation'];
const LANES = ['infra', 'app', 'product', 'both'];
// `prototype` is also the one conventional default directory: exactly this literal is allowed, once.
const ALLOWED_PROTOTYPE_LITERAL = "dir || 'prototype'";

export function violations(src) {
  const code = stripComments(src);
  const found = [];
  for (const needle of ['stage/', 'track/']) if (code.includes(needle)) found.push(needle);
  const literals = [...code.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)].map((m) => m[2]);
  // A quoted value handed to the {slug} filler is a project's slug written into a script.
  if (/\bfill\([^()]*,\s*['"`]/.test(code)) found.push('a literal slug passed to fill()');
  for (const lit of literals) {
    if ([...STEPS, ...LANES].includes(lit.trim().toLowerCase())) found.push(`literal ${JSON.stringify(lit)}`);
  }
  return found;
}

// config.mjs also holds the older issueFlow code (a `both` default, an install hint naming the
// org); that predates this guard and is not what it protects. It covers everything from the
// prototypeFlow section on — the part this feature added.
const SECTION = '// ── prototypeFlow';
const FILES = ['scripts/prototype-links.mjs', 'scripts/lib/config.mjs'];
const source = (file) => {
  const src = readFileSync(join(REPO_ROOT, file), 'utf8');
  if (!file.endsWith('config.mjs')) return src;
  assert.ok(src.includes(SECTION), 'section marker moved: update the guard');
  return src.slice(src.indexOf(SECTION));
};

test('the guard sees a literal slug handed to the {slug} filler', () => {
  assert.deepEqual(violations("out.local = fill(cfg.localUrl, 'anything');"), ['a literal slug passed to fill()']);
  assert.deepEqual(violations('out.local = fill(cfg.localUrl, which.slug);'), []);
});

test('the guard itself catches vocabulary in code and ignores it in comments', () => {
  assert.deepEqual(violations("const s = 'implementation';"), ['literal "implementation"']);
  assert.deepEqual(violations('const s = "stage/plan";'), ['stage/']);
  assert.deepEqual(violations("if (x === 'app') {}"), ['literal "app"']);
  assert.deepEqual(violations('const l = `track/x`;'), ['track/']);
  assert.deepEqual(violations("// the stage/plan step is 'plan'\n/* 'app' and track/ */ const a = 1;"), []);
  assert.deepEqual(violations("const u = 'https://github.com/x'; // 'plan'"), []);
  assert.deepEqual(violations("const m = 'a'; const p = 'plan'; // x"), ['literal "plan"']);
});

for (const file of FILES) {
  test(`${file} names no step, lane or label scheme outside comments`, () => {
    const src = source(file);
    const found = violations(src.split(ALLOWED_PROTOTYPE_LITERAL).join('dir || DEFAULT'));
    assert.deepEqual(found, [], `vocabulary in ${file}: ${found.join(', ')}`);
  });

  test(`${file} has no hostname, repository slug or username in code`, () => {
    const code = stripComments(source(file));
    const hosts = [...code.matchAll(/https?:\/\/([^/'"`\s$]+)/g)].map((m) => m[1]);
    assert.deepEqual(hosts.filter((h) => h !== 'github.com'), [], 'only github.com (the tracker, a fact of gh) may appear');
    assert.ok(!/entercloud|ondrej/i.test(code));
  });
}

test('the default directory literal is present exactly once, in config', () => {
  const src = readFileSync(join(REPO_ROOT, 'scripts/lib/config.mjs'), 'utf8');
  assert.equal(src.split(ALLOWED_PROTOTYPE_LITERAL).length - 1, 1);
  assert.ok(!readFileSync(join(REPO_ROOT, 'scripts/prototype-links.mjs'), 'utf8').includes("'prototype'"));
});
