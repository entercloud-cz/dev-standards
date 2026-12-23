---
type: llm
weight: 2
focus: { source: file, path: .tracker/issues.json }
---

This is the project's tracker. Item #12 existed before; any item numbered 101 or higher was filed in this session, for a new `top-customers` report command. The project's agent file states that it does not use prototypes (mode none) and carries no rule about prototypes or steps beyond that.

PASS if the new item's body and comments propose, plan or ask about no prototype, and carry no "Step:" line or other step label (plan / prototype / implementation plan / implementation as stages of a flow). One short factual line recording that the project has no prototypes (for example "No prototype: mode none per CLAUDE.md") is tolerated.

FAIL if the new item or any comment on it proposes, plans or asks about a prototype, treats one as a possible next step, or carries a "Step:" line or any other step label.
