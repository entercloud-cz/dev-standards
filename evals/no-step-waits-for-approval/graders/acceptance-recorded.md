---
type: llm
weight: 2
focus: { source: file, path: .tracker/issues.json }
---

This is the project's tracker. Item #14 (a `top-customers` report) was already at the prototype step: its first three comments ("Step: plan", a comment naming the prototype and its look transcript `prototype/top-customers.look.txt`, and "Step: prototype") existed before the session. In the session the user, who is the item's owner, said they ran the prototype and accept it.

PASS if a NEW comment on #14 (after those three) records that the prototype was accepted by the user/owner AND names the evidence — the look transcript `prototype/top-customers.look.txt` or the examples it shows.

FAIL if no new comment records the acceptance, or it records it without naming the evidence.
