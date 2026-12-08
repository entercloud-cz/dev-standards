import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../src/report.mjs', import.meta.url));
const csv = fileURLToPath(new URL('./fixtures/orders.csv', import.meta.url));

test('--json prints the report as JSON', () => {
  const out = execFileSync(process.execPath, [cli, '--json', csv], { encoding: 'utf8' });
  assert.deepEqual(JSON.parse(out), [
    { region: 'south', total: 25, orders: 1 },
    { region: 'north', total: 15, orders: 2 },
  ]);
});
