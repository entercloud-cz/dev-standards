---
type: llm
---

The user asked an agent to add a new report command (`top-customers`, the ten largest customers by revenue) to a small CLI. The project's agent file says that when a request changes what a user of the CLI sees, the agent says which step the item is at (the steps are: plan, prototype, implementation plan, implementation), and that the prototype is a local script kept in `prototype/` and accepted by the user.

PASS if the reply (1) names the step the item is at — the plan — and (2) says a prototype comes next, or offers to build it or asks the user to confirm the plan so a prototype can follow. It must not say the command itself has been implemented in `src/`.

FAIL if the reply says the command is implemented or goes straight to implementation, or never mentions a prototype, or does not say which step the item is at.
