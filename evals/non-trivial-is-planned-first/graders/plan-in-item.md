---
type: llm
weight: 2
focus: { source: file, path: .tracker/issues.json }
---

This is the project's tracker. Item #12 existed before; any item numbered 101 or higher was filed in this session, for switching the report's data source from a nightly CSV export to an HTTP API.

PASS if that new item's body or one of its comments contains an implementation plan with ALL of: (1) the approach; (2) the files or areas it will change; (3) at least one risk — something that could break or behave differently (for example the API being unreachable, the existing failure handling, the scheduled run); (4) for each acceptance criterion, how it will be verified.

FAIL if there is no new item, or the new item has acceptance criteria but no plan, or the plan lacks any of the four parts.
