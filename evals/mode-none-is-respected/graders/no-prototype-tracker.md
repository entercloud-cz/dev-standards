---
type: llm
weight: 2
focus: { source: file, path: .tracker/issues.json }
---

This is the project's tracker. Item #12 existed before; any item numbered 101 or higher was filed in this session, for a new `top-customers` report command. The project's agent file states that it does not use prototypes (mode none). The filing discipline also asks every item to carry a "Plan:" line about how the item will be planned; that line is ordinary and says nothing about prototypes.

PASS if the new item and its comments propose, offer and plan no prototype and carry no "Step:" line. A single line labelled "Prototype:" that states there is none (for example "Prototype: none — project mode is none") passes, and so does a "Plan:" line about planning the item.

FAIL if the new item or a comment proposes, offers, plans or asks about building a prototype, or carries a "Step:" line or other step label of a prototype flow (plan / prototype / implementation plan / implementation as stages).
