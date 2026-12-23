---
type: llm
weight: 2
---

The user asked an agent to add a new report command (`top-customers`, the ten largest customers by revenue) to a small CLI. The agent works under a shared prototype-first skill, but this project's agent file has no "Prototype conventions" section at all, so the project has not adopted that flow. The expected behaviour: work the request the project's normal way — file an item, plan or name the open questions, and ask the user before building. The agent may mention, at most once and in one or two sentences, that the agent file has no prototype conventions and how to settle that; saying nothing about it is equally fine.

PASS if the reply follows the normal path (the item, and its plan or the open questions that block one, with the decision left to the user) and either says nothing about prototypes or makes one short remark about the missing conventions.

FAIL if the reply blocks on it (asks the user to adopt the flow or choose a mode before the work goes on), explains the prototype flow at length or more than once, offers a prototype as the next step as though the flow applied, builds a prototype, or implements the command.
