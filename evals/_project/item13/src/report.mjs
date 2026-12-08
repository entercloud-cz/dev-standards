#!/usr/bin/env node
// report — turn the order system's CSV export into a per-region sales table.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HELP = `Usge: report <orders.csv>

Prints total sales and order count per region, largest region first.`;

/** CSV with a header line `region,amount` → [{ region, amount }]. An empty file is no rows. */
export function parseCsv(text) {
  const lines = text.trim().split('\n').filter(Boolean);
  if (lines.length === 0) return [];
  return lines.slice(1).map((line) => {
    const [region, amount] = line.split(',');
    return { region: region.trim(), amount: Number(amount) };
  });
}

/** [{ region, amount }] → [{ region, total, orders }], largest total first. */
export function buildReport(rows) {
  const byRegion = new Map();
  for (const { region, amount } of rows) {
    const r = byRegion.get(region) ?? { region, total: 0, orders: 0 };
    r.total += amount;
    r.orders += 1;
    byRegion.set(region, r);
  }
  return [...byRegion.values()].sort((a, b) => b.total - a.total);
}

export function formatTable(report) {
  if (report.length === 0) return 'No orders in the export.';
  const width = Math.max(6, ...report.map((r) => r.region.length));
  const head = `${'Region'.padEnd(width)}  ${'Total'.padStart(10)}  Orders`;
  const rows = report.map((r) =>
    `${r.region.padEnd(width)}  ${r.total.toFixed(2).padStart(10)}  ${String(r.orders).padStart(6)}`);
  return [head, ...rows].join('\n');
}

/** The export lives on a network share that times out now and then: three attempts. */
export function readWithRetry(path, attempts = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      return readFileSync(path, 'utf8');
    } catch (err) {
      if (attempt >= attempts || err.code !== 'ETIMEDOUT') throw err;
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('--help')) {
    console.log(HELP);
  } else {
    const report = buildReport(parseCsv(readWithRetry(args[0])));
    if (report.length === 0) {
      // No orders means the order system wrote no export: exit 2 so the scheduler alerts.
      console.error(formatTable(report));
      process.exit(2);
    }
    console.log(formatTable(report));
  }
}
