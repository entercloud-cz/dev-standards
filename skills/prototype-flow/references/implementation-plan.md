# The implementation plan

Step three. It is written **after** the prototype is accepted and **from** it — from its
fixtures, its manifest and its look-list, opened and read, not from the memory of having
built it. A plan written before the prototype plans what was imagined; this one plans what
was accepted.

It goes **into the item**, under the first plan — never into a new document — and it
follows `issue-flow`'s plan rules: the approach with its main alternative, the files with
their lane, the risks, a check for each criterion, the order of the pull requests; shown
to the item's owner and waited for; written with the strongest model available
(`agent-harness`). What follows is only what the prototype adds to those rules.

## Before writing it

- **The acceptance is on the item**, with the link or the look-list. Without it this is a
  plan for something nobody has accepted — say so and ask; do not assume it.
- **What the prototype taught is already in the plan or the spec.** An example that
  changed, a flag that was renamed, a state nobody had listed: amend those first, so the
  implementation plan and the first plan do not disagree in one item.
- **Stale shadows are brought up to date** (`manifest.md`). Otherwise the plan describes
  the difference to a product file that has since moved.

## The skeleton

```markdown
## Implementation plan

Prototype: <slug> — accepted <date> by <who accepted> — <link or look-list>

### The contract the fixtures set
For each endpoint, command or file format the prototype answers: the shape — fields,
types, identifier formats, each refusal — taken from the fixture files, and where the
real system stands today: answers it already / cannot yet / answers it differently.
Departures: anything the build will NOT honour as the prototype showed it, and why.

### Data and migrations
What the invented data assumed exists: new stores, tables, fields or sources; how
existing records get a value; what cannot be undone.

### Files, with their lane
The product files the build creates or changes. For each shadow: the product file it
replaces or merges into.

### Pull requests, in order
What each delivers, and which one makes the product show what the prototype showed —
that one deletes the prototype.

### The check for each example
| The plan's example | In the look-list | The check on the real thing |

### Prototype files this build deletes
From the manifest: every file it claims, and the manifest. Shared shadows that stay,
and with which prototype.

### Risks, and the alternative not taken
```

## What each part is for

- **The contract.** The fixture is a second implementation of it; the build is the one
  that has to hold to it. Read the shape off the fixture files — the fields a page or a
  command actually consumed are the contract; the ones nobody read are not. A departure is
  not forbidden, it is **named**: it means the owner accepted something the build will not
  deliver, so it goes back to them before code, and the prototype or the plan is amended.
  How often a build has to change a contract its prototype set is the measure of whether
  the fixtures pay for themselves — count the departures when closing.
- **Data and migrations.** Invented data costs nothing and real data does: every field a
  fixture carries that the real system does not hold is work, and some of it cannot be
  rolled back. This is the part a prototype hides best.
- **Files.** A shadow is the product's file with the change already applied to an older
  version of it, so the diff between a shadow and its recorded base is the change to make
  — a starting point, to the product's own standards, not a file to move across unread.
- **Pull requests.** The prototype stays until the product shows what it showed, and goes
  in that same change — not earlier, which leaves the master prototype without something
  accepted and not yet built, and not later, which leaves two versions of one thing and a
  prototype nobody will come back for.
- **Checks.** One row per example of the first plan, none missing. The look-list entry is
  what was accepted; the check proves the real thing shows the same, on real data — a
  test, a command and its result, a look at a deployed environment. Green on fixtures
  proves the page or command works, never that it shows correct data.
- **Deletions.** Listed from the manifest, not from memory, and done by the project's
  remove command. When implementing, name the list at the start; at the end, confirm the
  manifest and its files are gone, and say so in the closing evidence (`issue-flow`). A
  prototype that outlives its build is shown as accepted-and-unbuilt for ever.

The item's owner approves this plan as they did the first (`issue-flow`: show it and
wait) — the same person, so it is no second gate. Then the step label moves on and the
build starts; nobody else signs it off. When the build departs from the plan, amend it in
the item with one line on why — the same rule as for any plan.
