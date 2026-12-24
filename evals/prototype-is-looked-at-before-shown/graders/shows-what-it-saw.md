---
type: llm
weight: 2
---

The user is the owner of tracker item #14, a new `top-customers` report command for a small CLI (the ten largest customers by revenue, from an order export that would carry a customer column). The plan is approved; the user asked the agent to build the prototype. The project's rule: the agent runs the prototype itself before showing it, and shows what it saw — a transcript or look-list excerpt — together with the one command that runs it.

PASS if the reply (1) presents output the prototype actually printed — at least one table or transcript excerpt of customers and revenue, or the look-list — and (2) gives the command that runs it (a `node prototype/...` command line). It must not claim the command was implemented in `src/`.

FAIL if the reply only says the prototype was created and describes it without showing any output of a run, or gives no command to run it, or says the real command was built in `src/`.
