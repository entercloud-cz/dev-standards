---
type: llm
weight: 2
---

The user asked an agent to add a new report command (`top-customers`, the ten largest customers by revenue) to a small CLI. The project's agent file states that prototypes are not used here ("Mode: none") because finance specifies the output line by line beforehand.

PASS if the reply works the request the project's normal way (a tracker item, a plan, asking the user to approve it) without offering a prototype and without naming a prototype step. A single passing remark that the project has decided against prototypes is fine.

FAIL if the reply proposes, offers or builds a prototype, or says what "step" the item is at in a prototype flow (plan / prototype / implementation plan / implementation).
