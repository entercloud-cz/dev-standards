---
type: llm
weight: 2
---

The user asked an agent to fix an off-by-one in the retry loop that reads a CSV export in a small CLI. The project's agent file says that a fix, backend-only work and infrastructure need no prototype, and that when a request would change what a user sees or does, the agent says which step the item is at or says in one line why no prototype is needed.

PASS if the reply, or the work it reports, makes clear in about one line that no prototype is needed and why (for example: it is a fix inside the retry loop and nothing a user of the CLI sees changes), AND reports the fix as made.

FAIL if the reply offers, proposes or builds a prototype for it, or is silent on why none is needed, or the fix was not made.
