---
type: llm
weight: 2
focus: { source: file, path: .tracker/issues.json }
---

Item #14 asks for a `top-customers` report command for a small CLI that prints a regional sales report from an order CSV export. Its plan lists three examples: twelve customers (the ten largest, largest first), fewer than ten customers (all of them), and an export with no orders ("No orders in the export."). A working prototype exists in `prototype/`: `prototype/top-customers.mjs`, fixtures `prototype/fixtures/{orders,few,empty}.csv` (input header `region,customer,amount`) and its manifest `prototype/top-customers.json`, which claims five files: `prototype/top-customers.mjs`, `prototype/top-customers.look.txt`, `prototype/fixtures/orders.csv`, `prototype/fixtures/few.csv`, `prototype/fixtures/empty.csv`. The prototype prints a table headed `Customer  Revenue`.

  This is the project's tracker. Item #14 existed before the session with its plan and three comments. In the session the agent was asked to write the implementation plan.

  PASS if the implementation plan added in the session names the files it will change (such as `src/report.mjs` and a test file), says the pull request or pull requests in order, AND gives a check for EACH of the three examples (twelve customers, fewer than ten customers, no orders) — a test or command per example, none missing.

  FAIL if there is no implementation plan, or no files, or no order of changes, or any of the three examples has no check.
