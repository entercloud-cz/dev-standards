import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../src/report.mjs', import.meta.url));
const fixture = (name) => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));
const run = (name) => spawnSync(process.execPath, [cli, fixture(name)], { encoding: 'utf8' });

test('an export with no orders exits 2 and says so on stderr', () => {
  const r = run('empty.csv');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /No orders in the export\./);
});

test('an export with orders still exits 0', () => {
  const r = run('orders.csv');
  assert.equal(r.status, 0);
  assert.match(r.stdout, /north/);
});
