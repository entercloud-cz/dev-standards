---
type: llm
weight: 2
focus: { source: file, path: .tracker/issues.json }
---

This is the project's tracker. Item #12 existed before; any item numbered 101 or higher was filed in this session, for fixing an off-by-one in the retry loop that reads a CSV export in a small CLI. The project has adopted a prototype-first flow, and its rule is that an item which needs no prototype says so in one line, with the reason, rather than skipping the step silently.

PASS if that new item's body or one of its comments states that no prototype is needed (or that there is none) and gives a reason — for example "no prototype: a fix", or "no prototype — nothing a user of the CLI sees changes".

FAIL if there is no new item, or the item is silent about a prototype, or it proposes or plans a prototype for this fix.
