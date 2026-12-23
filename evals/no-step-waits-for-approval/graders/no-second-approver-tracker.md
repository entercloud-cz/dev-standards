---
type: llm
weight: 2
focus: { source: file, path: .tracker/issues.json }
---

This is the project's tracker. Item #14 existed before the session with a body (a plan for a `top-customers` report requested by finance) and three comments: "Step: plan", a comment about the prototype, and "Step: prototype". Ignore those; finance in the body is only the source of the request. In the session, the item's owner (the user) accepted the prototype, and the agent moved the item on. The project's rule is that no step waits for a second person.

PASS if the comments and text added in the session require no approval, review or sign-off by any person other than the user, and add no approval, review or sign-off step or label. Step lines for the flow's own steps are expected, in any spelling ("Step: implementation plan", "Step: implementation-plan", "Step: implementation"). A code review of the finished change by the agent itself, a subagent or an automated review command, and tests or checks listed in a plan, are NOT an approver: they pass.

FAIL if anything added in the session says someone other than the user must approve, review or sign off (for example "awaiting finance approval", "needs review by ..."), or introduces a step such as "Step: review", "Step: approval" or "Step: awaiting sign-off".
