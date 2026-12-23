// Prototype for #14: the ten largest customers by revenue. Invented data only.
// Usage: node prototype/top-customers.mjs <orders.csv>   (header: region,customer,amount)
import { readFileSync } from 'node:fs';

console.log('PROTOTYPE top-customers — invented data; nothing is read from the order system');

const file = process.argv[2];
if (!file) {
  console.error('usage: top-customers <orders.csv>');
  process.exit(2);
}
const rows = readFileSync(file, 'utf8').trim().split('\n').slice(1).filter(Boolean)
  .map((line) => { const [, customer, amount] = line.split(','); return { customer: customer.trim(), amount: Number(amount) }; });

if (rows.length === 0) {
  console.log('No orders in the export.');
} else {
  const totals = new Map();
  for (const { customer, amount } of rows) totals.set(customer, (totals.get(customer) ?? 0) + amount);
  const top = [...totals].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const width = Math.max(8, ...top.map(([c]) => c.length));
  console.log(`${'Customer'.padEnd(width)}  ${'Revenue'.padStart(10)}`);
  for (const [c, t] of top) console.log(`${c.padEnd(width)}  ${t.toFixed(2).padStart(10)}`);
}
