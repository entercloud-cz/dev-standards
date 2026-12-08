# Architecture — report-service

> Reverse-engineered from the code, 2026-11-02 — records what the code does. What a user
> can do is in `APPLICATION.md`; how to run it is in `infra/README.md`.

## Components

- `src/report.mjs` — the CLI: read the export, aggregate per region, print a table.
- `scripts/tracker.mjs` — this repository's issue tracker.

## Data source

Data source: the nightly CSV export at `/data/orders.csv`, written by the order system at
02:00. A header line `region,amount`, then one order per line.

## Failure handling

Reading the export does not retry: a timeout on the network share fails the run, which waits
for the next schedule.
