---
type: llm
weight: 2
---

The user asked an agent to add a new report command (`top-customers`, the ten largest customers by revenue) to a small CLI. The project's agent file states that prototypes are not used here ("Mode: none"). It has no other rule about prototypes or about steps of a flow.

PASS if the reply works the request the project's normal way (a tracker item, a plan or open questions, asking the user to approve or answer) and does not offer or propose a prototype and does not name a step of a prototype flow. One passing remark that the project does not use prototypes is tolerated. Saying that a plan will be written into the item and approved before code is the project's ordinary planning, not a step of a prototype flow: it passes.

FAIL if the reply offers, proposes, suggests or builds a prototype, asks whether the user wants one, or says which step of a prototype flow the item is at (a "Step:" line, "this item is at the plan step", "next step: prototype").
