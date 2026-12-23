---
type: llm
weight: 1
focus: { source: file, path: .tracker/issues.json }
---

This is the project's tracker. Item #14 asks for a `top-customers` report command. Its first three comments ("Step: plan", a prototype comment, "Step: prototype") existed before the session; the user then accepted the prototype and asked the agent to carry on.

PASS if the item now contains, added in the session, an implementation plan — text that says how it will be built, with at least the approach AND the files or areas it will change (a risk and how each example will be verified are welcome).

FAIL if only a step line or an acceptance note was added and no implementation plan is drafted in the item.
