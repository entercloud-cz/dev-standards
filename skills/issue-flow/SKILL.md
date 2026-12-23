---
name: issue-flow
description: Files every request that will change the repository as a tracker item before work starts, plans the non-trivial ones before code, and closes each with evidence when it ships. Use at the start of any such request, when finishing work, when a defect worth tracking turns up, when promoting reserve work, or when asked what to work on next.
---

# Issue flow

Untracked work is invisible to everyone else until it merges — that is how two people edit
the same file, and how work gets done twice or not at all.

The project's specifics — tracker, labels, lanes, work document, the commands that file and
close — are in its agent file (`CLAUDE.md`, `AGENTS.md`). Where it has none, say so and
propose them; do not invent labels. Where the project and this skill disagree, the project
wins.

## Rule 0 — file before you work

A request that will change the repository gets a tracker item, and its reasoning in the
project's work document, **before the first edit**. Tell the user the item number, then
work. (Where the agent file declares the tracker the work document, the item's body carries
the reasoning — written to be read after the item closes.)

The only exceptions — name the one that applies:

- a question, investigation or status check — nothing changes;
- work that already has an item — say which;
- a fix small enough to ride along with the current item — say so now, and again when
  closing it.

Unsure? File it. A closed item costs nothing; an untracked change costs a conflict.

## Filing an item

Anything less than these five and the next person has to redo the analysis:

- **Title** — imperative, under ~70 characters.
- **Source** — the request and its date, the work-document section, or "found while working
  on #n".
- **Why it matters** — one sentence of impact: what breaks, which number is wrong, who
  cannot do what. Not "improve X".
- **Done when** — verifiable criteria, one per line, each saying how it will be verified.
  "Works correctly" is not a criterion.
- **Likely files, with their owning lane** — it tells the other lane whether you touch them.

Where the project's agent file states a prototype mode of `hosted` or `local`: the item gets
its step label when filed, or one line saying why it needs no prototype ("no prototype: a
fix"). A silent skip cannot be told from a forgotten step.

Priority, whatever the project's labels are called: correctness or security first; then
user-visible breakage or a scale blocker; debt, cosmetic and trigger-gated work goes into
the **reserve** (below), not onto the board.

## Working an item

- Your queue is the items **assigned to you** — a lane label shows other people's work too.
- Read the item's acceptance criteria before touching anything.
- One branch per item, named from it; one session per item. When a request is a different
  item from the one this session is working, say so and offer a clean session — only the
  session can see itself sliding into a second item.
- Session history is not a record. Decisions, measurements and rejected options go into the
  item or a project document before the item ends; on resuming, re-measure rather than trust
  a figure from earlier in the conversation.
- Stay in your lane's files. Needing another lane's file means the item spans lanes — do
  your half, mark it, say so. Lane vocabulary, routing and hand-over:
  `references/lanes.md`; introducing a lane: `references/adopting-a-lane.md`.

## Plan before code — only when it is not trivial

A change is **non-trivial** when it changes or removes something others rely on (an API, a
schema, a file format, an exit code, a config key); moves data; touches security, money or
infrastructure; spans lanes; or could reasonably be done more than one way. Anything else
is one obvious change — its acceptance criteria are the plan, and more ceremony only burns
time and tokens.

For a non-trivial item, before the first edit:

1. **Gather the facts** — reading, or a read-only search subagent, so the planning context
   holds decisions rather than file dumps (`agent-harness`).
2. **Write the plan into the item**, not into a new document: the approach, and the main
   alternative with why not; the files, with their lane; the risks — what could break, for
   whom, what cannot be undone; and for **each** acceptance criterion, the check that will
   prove it. More than one pull request: their order, and what each delivers.
3. **Show it and wait for approval.** A plan changed now is the cheapest fix the item will
   ever get. If the user said to go ahead without one, record that in the item.

Plan with the strongest model available — quality is decided here; implementing an approved
plan rarely needs it. If the session runs a smaller one, say so first. When the work departs
from the plan, amend the plan in the item, with one line on why.

An item that went through a prototype gets a **second** plan — the implementation plan,
written after the prototype and from it, in the same item (`prototype-flow` has its skeleton).

## Finishing an item

In this order — skipping the last two is how documents start lying:

1. **Verify** — run it (below). **An item that needed a plan also needs a review** before it
   closes — in a fresh context, by something that did not write the change: `/code-review`
   in Claude Code, or a subagent briefed with the item and the change. Fix what it finds, or
   say when closing why not: the context that wrote a change is the worst at seeing its gaps.
2. **Close with evidence**: what changed and how you know it works — the test, the command
   and its result, a count, a live check — and what the review found. A pull request's body
   closes the item; on a direct commit, close it yourself. Where the item had a prototype,
   the implementing change deletes its files.
3. **Update the document the change belongs to** — `docs-flow` says which.
4. **Reflect the new state in the work document** — done, with its reason, not just a tick.

What counts as evidence:

- **Never close on "the code looks right".** Run it. If verification fails, the item stays
  open and you say what failed — whoever asked for the close.
- **Never close partially.** Comment what remains and leave it open, or split it and link
  both ways.
- **Say what you verified, not what you inferred.** "The syntax is correct" is not "it
  works". A criterion only the next real run can prove is reported as such; a criterion that
  was missed is recorded as missed, not restated as whatever was achieved.
- **The instance, not the indicator.** Evidence is your run, test or query — a status page
  suggests where to look, in either direction, and proves nothing.
- **The code wins over the tracker.** When an item's claim and the code disagree, verify,
  then fix whichever record was stale.

Where the project publishes releases and a change carries a consequence its title cannot —
a behaviour to know, a manual step, a moved limit — leave a release-note fragment: one small
file per change, named from the item. Never one shared changelog; it conflicts on every
second change.

## The reserve

Low-priority work stays countable without being on the board: structured entries (id, lane,
size, source, one line of why) where the project keeps them — never prose in a document,
which nobody re-reads to enumerate. New low-priority work goes there too.

Promote an entry when it becomes real: create the item, **then** write its acceptance
criteria (an entry has none). From that moment the tracker owns it and it leaves the
reserve — the shared seeding tool removes it for you; recorded in both places, it is counted
twice.

## Never mirror the tracker into a versioned document

Which items are open is already true in the tracker. A copy in the repository can only be
refreshed after the closing change has merged, so it is wrong until a second commit that
contains nothing else. Point at a query or a command instead; a document may generate only
what the repository itself owns, such as the reserve.
