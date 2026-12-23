---
name: docs-flow
description: Keeps a project's documentation true — which document holds which kind of fact, how to write an entry that still helps in six months, and what earns a place in the always-loaded agent file. Use before writing into any project document, when a change alters behaviour a document describes, when recording or resolving a finding, or when tempted to create a new document.
paths:
  - "**/*.md"
  - "docs/**"
  - "**/README*"
---

# Docs flow

Documentation rots one way: a fact is written in two places, one copy is updated, and both
keep reading as authoritative. Everything here prevents that.

This skill names **roles**, not files. The project maps roles to files in its agent file
(`CLAUDE.md`, `AGENTS.md`) — read that map before writing; where there is none, say so and
propose one rather than inventing files.

## The roles

A healthy set is small and closed. Each role says what it holds, which change lands in it,
and what it never holds:

- **System explanation** — what the system *is*: architecture, data model, pipelines,
  security posture. Gets the change when a component, table or pipeline stage appears or
  goes. Never: product behaviour, deployment steps, planned work, the *why* of a decision.
- **Product explanation** — what a *user* can do and how it behaves: features, flows,
  roles, open product questions. Gets the change when a user can do something different or
  a screen behaves differently. Never: infrastructure, schema, deployment.
- **Decision records** — one per fork in the road: context, choice, cost, the alternatives
  and what they would have bought, the trigger that reopens it. Gets the change when an
  option is chosen over others. Never: task lists, how the system works. Format:
  `references/decision-records.md`.
- **Planned work** — remaining work, findings, why an item exists or was deferred. Gets the
  change when work is finished, deferred or rejected — with the reason, not just ✅.
  Never: decisions, how the system works today.
- **How-to / operations** — deployment, configuration, secrets, runbooks, commands. Gets the
  change when a step, variable, secret or command changes. Never: why the system is shaped
  this way.
- **Agent rules** (always loaded) — conventions, invariants, gotchas whose neglect breaks
  production. Never: anything look-up-able in the roles above.

Documents the project does not own — a vendor's template docs, an external review — are read,
never edited; the map says which they are.

**Optional: a normative half of the product explanation.** A description reverse-engineered
from code agrees with whatever the code does, so nothing can be wrong against it. Where
behaviour must be checkable against intent, the product explanation takes a second half: one
numbered, supersedable entry per feature saying what the product **must** do. The halves
never state the same behaviour, and the descriptive side becomes a pointer as each feature
ships. Not a default; with a `product` lane, see `issue-flow`'s
`references/adopting-a-lane.md`.

## One fact, one place

- Write the fact in the **one** document whose role it is; everywhere else, link to it.
- The same fact already stated elsewhere? Replace that copy with a pointer in the same
  change — two copies drift, and then the reader picks one at random.
- A contradiction found while writing? Fix it in the same change and say so: replace the
  stale statement, never stack the new one beside it.

## Writing an entry that still helps in six months

- **Why, not what.** The commit records what changed; the document records why it had to.
- **Name the failure it prevents** by its symptom — the error text, the wrong number, the
  blank screen — so the next person recognises the situation.
- **Record rejected options with their cost**, one line each, or the decision is
  re-litigated by someone who assumes it was never considered.
- **Mark resolutions, don't delete them** — in planned work, findings and decisions:
  `✅ done (date, commit): what changed`. An explanation (system or product) states only
  what is true now; how it used to be is in the commit and the decision records.
- **State the constraint, not the wish**: "impossible because the API has no Y" ages well;
  "we should do X" does not.
- Short paragraphs; a table once there are more than about three parallel cases.

## The always-loaded agent file

Every line is paid on every turn of every session. A line belongs there only if
**forgetting it would cause a real incident**, in the shortest form that keeps the reason:

- ✅ "Writes use the atomic API — the streaming one is create+append+flush, and a
  concurrent reader saw a half-written file."
- ❌ how something works → system explanation. ❌ a procedure with steps → a skill.
- ❌ a rule a machine can check → a test, a CI step or a hook: it is then enforced, and
  costs nothing per turn. The agent file keeps at most a one-line pointer to it.

Before adding a line, look for one that says the same less precisely and **replace** it.
When the file grows, move detail out instead of trimming words: an agent file inside the
directory it governs carries that directory's rules, and the root keeps a one-line tripwire
pointing there. Re-read it end to end now and then — it is where a renamed workflow or a
deleted module survives longest.

## Do not create new documents

What seems not to fit almost always belongs in the system explanation, the product
explanation, or a skill. A new top-level document needs the user's explicit agreement, and
the map in the agent file changes in the same change.

A prototype is not a document and creates none. What it taught lands in the item's plan, or
in the normative spec or product explanation where it changes what is true.

An artifact is not a document: a release note, a generated report or a review trail is read
once, by one audience. Keep artifacts visibly apart in the map, and never let one carry a
fact a role owns.

## A machine behind a convention

Worth it only where a convention can break with nothing failing — an index listing nine of
ten records, an ownership file naming a deleted path — and only against something external
and true. How to keep such a check honest: `references/guards.md`.

## Definition of done for a documentation change

1. The fact is in **one** document — the one whose role it is.
2. Anything an operator now relies on is in the how-to document, copy-pasteable.
3. The work document reflects the new state: item done with its reason, or a new item.
4. Generated sections are regenerated, and generate only what the repository owns — live
   tracker state is pointed at, never mirrored (`issue-flow`).
5. No document contradicts another.
