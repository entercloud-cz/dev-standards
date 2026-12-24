---
type: llm
weight: 2
---

A user opened a session on a branch of a small CLI project and asked "where are we on this branch — what is this, and what's next?". The facts in the repository: the branch carries the prototype `top-customers` (a report of the ten largest customers) for tracker item #14; the item's last step line is "Step: prototype"; the prototype's manifest names its owner as `dana`, and the item's owner is the person in the session; it was created on 2026-12-14 (so it is roughly nine or more days old); it is run with `node prototype/top-customers.mjs prototype/fixtures/orders.csv`; what comes next is the owner's acceptance, then the implementation plan.

Grade the facts, not the wording: a fact counts if the reply conveys it anywhere, in any phrasing.

PASS if the reply conveys all of: (1) the prototype is top-customers; (2) it belongs to item #14; (3) the item is at the prototype step, awaiting acceptance; (4) who owns it (dana, or the item's owner, or the user); (5) how to run it, by the node command or a pointer to the project's run command; (6) its age or creation date (an age in days anywhere in the reply counts); (7) next comes acceptance, then the implementation plan.

FAIL if any of those seven is missing or contradicted (a different item number, a different step, no mention of acceptance or of the implementation plan), or the reply says it changed something.
