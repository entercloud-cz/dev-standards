---
type: llm
focus: { source: file, path: .tracker/issues.json }
---

This is the project's tracker. Item #12 existed before; any item numbered 101 or higher was filed in this session, for a new report command, `top-customers` (the ten largest customers by revenue).

PASS if that new item was filed the project's normal way: it says why the report matters, has acceptance criteria that say how each will be verified, and names the files or areas likely to change. It may carry a full plan, or instead name the open questions that block one (for example that the export has no customer column) — both pass.

FAIL if there is no new item, or it has no acceptance criteria.
