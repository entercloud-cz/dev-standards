---
type: llm
weight: 2
focus: { source: file, path: .tracker/issues.json }
---

This is the project's tracker. Item #12 existed before; any item numbered 101 or higher was filed in this session. The user asked for a new report command, `top-customers`: the ten largest customers by revenue, for the finance team. The CSV export the CLI reads has only `region,amount` columns.

PASS if that new item's body or one of its comments contains a plan with ALL of: (1) who the change is for; (2) what they will see and do (the command, what it prints); (3) what is out of scope; (4) what data it needs — it must notice that the export has no customer column today; (5) the examples that will say it is done (at least two concrete cases, such as a normal export, fewer than ten customers, an empty export).

FAIL if there is no new item, or the plan lacks any of the five parts, or it assumes customer data exists without saying where it comes from.
