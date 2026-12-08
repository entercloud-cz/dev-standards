# Decision records — MADR-lite

One record per fork in the road, numbered, in the project's decision-records location (the
agent file's map says where):

```markdown
# NNNN — Short imperative title

- **Status:** Accepted | Superseded by NNNN | Deprecated
- **Date:** YYYY-MM-DD

## Context
The forces: the constraint, incident, measurement or product rule that demands a choice.

## Decision
What we do, in one or two sentences.

## Consequences
What this costs us, what it forbids, what must be respected from now on.

## Alternatives considered
Each one: what it would have bought, what it would have cost.

## Revisit when
The observable trigger that reopens this. Omit only if there is none.
```

- **A record is never edited into a lie.** Reversing a decision is a new record, and the old
  one is marked `Superseded by NNNN`. Numbers are permanent; gaps are fine.
- **Most records do not die whole** — say which part did: `Accepted · the unconditional half
  superseded by NNNN`. A single consequence that stopped being needed is annotated with the
  date and why. Mark, don't rewrite: the reasoning was sound on its premise, and the premise
  is what changed.
- **Before anything is built against it, amending in place is honest; after, it is not.** An
  unbuilt record may take a dated amendment note in its status (what changed, who decided).
  Once code depends on it, the only honest move is a new record.
- **Name other relationships** — `Amends`, `Refines`, the linked work item — as metadata
  lines, so a reader lands on the whole thread.
- **A trigger that fires does not always reverse the decision.** "Trigger fired, decision
  confirmed by NNNN" is a decision doing its job, and stops the question being reopened a
  third time.
- **Keep the trigger observable.** "The same fix is needed in 3+ pages" reopens a decision;
  "when it feels slow" reopens nothing.
- The system explanation links decisions in an **index-only table** (decision → link), so
  every *why* exists in exactly one place.
- A project may compact the sections into bullet lines — it records the chosen shape in the
  decision-records location itself and keeps every record consistent with it.
