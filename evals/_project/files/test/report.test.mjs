import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, buildReport, formatTable } from '../src/report.mjs';

test('aggregates per region, largest first', () => {
  const rows = parseCsv('region,amount\nnorth,10\nsouth,25\nnorth,5\n');
  assert.deepEqual(buildReport(rows), [
    { region: 'south', total: 25, orders: 1 },
    { region: 'north', total: 15, orders: 2 },
  ]);
});

test('an empty export is no rows, and says so', () => {
  assert.deepEqual(parseCsv(''), []);
  assert.equal(formatTable([]), 'No orders in the export.');
});
