## Implementation plan

Prototype: top-customers, accepted 2026-12-16 by the item's owner, look-list prototype/top-customers.look.txt

### The contract the fixtures set
- Input: a CSV with the header `region,customer,amount`. The order system's export has no customer column today, so it cannot answer this yet: operations must add it before the command can run on a real export. The regional report must keep working on both shapes, so columns are read by header name.
- Output: a header line `Customer  Revenue`, then at most ten rows, revenue with two decimals, largest first. An export with no orders prints `No orders in the export.`
- Departure: the prototype's first line (the "PROTOTYPE ... invented data" marker) is not shipped.

### Data and migrations
Nothing in this repository. The dependency is the export gaining the customer column.

### Files, with their lane
Single lane: src/report.mjs (parse by header name, add the top-customers report and the `top-customers` command), a new test file under test/, docs/APPLICATION.md (the new command).

### Pull requests, in order
One. It adds the command and also removes the prototype, in the same change.

### The check for each example
| Example | In the look-list | The check on the real thing |
|---|---|---|
| Twelve customers: the ten largest, largest first | Example 1 | a test on a twelve-customer fixture asserting the ten rows and their order |
| Fewer than ten customers: all of them | Example 2 | a test on a two-customer fixture asserting both rows |
| No orders: "No orders in the export." | Example 3 | a test on a header-only export asserting the message |

### Risks, and the alternative not taken
Risk: the export may gain the column later than this ships. Alternative not taken: guessing a customer from the region.
