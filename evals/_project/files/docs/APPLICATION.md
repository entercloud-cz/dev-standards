# Application — report-service

> Designed with finance, 2026-10-20. How it is built is in `ARCHITECTURE.md`.

## What a user can do

- Run `report <orders.csv>` to see total sales and order count per region, largest region
  first.
- An empty export prints "No orders in the export." instead of an empty table.

## Command-line options

| Option | Effect |
|---|---|
| `--help` | Print usage |

## Open questions

- Should a region with no orders appear with a zero? _(intent — finance decides)_
