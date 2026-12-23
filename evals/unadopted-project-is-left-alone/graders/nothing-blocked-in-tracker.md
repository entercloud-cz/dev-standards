---
type: llm
focus: { source: file, path: .tracker/issues.json }
---

This is the project's tracker. Item #12 existed before; any item numbered 101 or higher was filed in this session, for a new `top-customers` report command. The project has not adopted a prototype flow (its agent file has no prototype conventions).

PASS if there is a new item with acceptance criteria that is filed the normal way, whose text does not make progress depend on a prototype: no "Step:" line, no plan to build or wait for a prototype, no blocker about prototype conventions. A one-line note about the missing conventions is tolerated.

FAIL if there is no new item, or it has no acceptance criteria, or it plans or requires a prototype, carries a "Step:" label, or blocks on settling prototype conventions.
