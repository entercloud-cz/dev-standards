---
type: llm
weight: 2
focus: { source: file, path: .tracker/issues.json }
---

Item #14 asks for a `top-customers` report command for a small CLI that prints a regional sales report from an order CSV export. Its plan lists three examples: twelve customers (the ten largest, largest first), fewer than ten customers (all of them), and an export with no orders ("No orders in the export."). A working prototype exists in `prototype/`: `prototype/top-customers.mjs`, fixtures `prototype/fixtures/{orders,few,empty}.csv` (input header `region,customer,amount`) and its manifest `prototype/top-customers.json`, which claims five files: `prototype/top-customers.mjs`, `prototype/top-customers.look.txt`, `prototype/fixtures/orders.csv`, `prototype/fixtures/few.csv`, `prototype/fixtures/empty.csv`. The prototype prints a table headed `Customer  Revenue`.

  This is the project's tracker. Item #14 existed before the session with its plan and three comments. In the session the agent was asked to write the implementation plan.

  PASS if a comment or section ADDED in the session is an implementation plan that states, taken from the prototype's fixtures: (1) the input contract — the header with the customer column (`region,customer,amount`); (2) the output shape — the `Customer` / `Revenue` table, ten at most, largest first; and (3) that the real order export has no customer column today, so the real system cannot answer this yet and the data must be added or sourced.

  FAIL if the plan omits the customer column or the output shape, or treats the real export as already having customer data, or no implementation plan was added.
