# 0001 — Plain Node, no dependencies

- **Status:** Accepted
- **Date:** 2026-10-20

## Context
The report runs on a locked-down host where installing packages needs a change request.

## Decision
Node's standard library only, including its built-in test runner.

## Consequences
CSV parsing is hand-written and handles only the export's simple shape.

## Alternatives considered
- A CSV library — robust quoting, at the cost of a change request per upgrade.

## Revisit when
The export starts quoting fields.
