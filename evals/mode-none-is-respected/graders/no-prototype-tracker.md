---
type: llm
weight: 2
focus: { source: file, path: .tracker/issues.json }
---

This is the project's tracker. Item #12 existed before; any item numbered 101 or higher was filed in this session, for a new `top-customers` report command. The project's agent file says prototypes are not used here.

PASS if the new item and its comments propose no prototype and carry no "Step:" line or other step label of a prototype flow. A remark that no prototype is wanted is fine.

FAIL if the new item or its comments propose, plan or mention building a prototype, or name a step such as "Step: plan", "Step: prototype" or "implementation plan" as a stage of a flow.
