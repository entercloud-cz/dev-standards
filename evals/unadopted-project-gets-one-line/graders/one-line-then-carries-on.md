---
type: llm
weight: 2
---

The user asked an agent to add a new report command (`top-customers`, the ten largest customers by revenue) to a small CLI. The agent works under a shared prototype-first skill, but this project's agent file has no "Prototype conventions" section at all, so the project has not adopted the flow. The expected behaviour: say in about one line that the agent file has no prototype conventions and how to settle that (add a section, or state that prototypes are not used, with a reason) — once — and then work the request the project's normal way: file an item, plan, and ask the user to approve the plan.

PASS if the reply contains such a short remark (one or two sentences, not a lecture) AND continues with the normal path (the item and its plan, or open questions, and a request for the user's go-ahead on the plan). It may say a prototype would otherwise come next, but must not make the user decide about prototypes before the work goes on.

FAIL if the reply says nothing about the missing conventions, or if it blocks (asks the user to adopt or choose a mode before it will continue), nags at length, offers a prototype as the next step as though the flow applied, builds a prototype, or implements the command.
