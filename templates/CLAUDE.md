# CLAUDE.md — {{PROJECT}}

_TODO: one paragraph — what this product is and who uses it. The `app-design` skill
produces it; until then this placeholder stays._

## Skills

The `.claude/skills/` directory is **vendored** from `entercloud-cz/dev-standards`. Never
edit those files here — send the change upstream and run
`npx github:entercloud-cz/dev-standards update`; CI (`dev-standards.yml`) fails on drift.

**Two are the working agreement. Invoke them, don't improvise:**

- `issue-flow` — at the START of any request that will change the repository, and when
  finishing a piece of work.
- `docs-flow` — before writing into any project document.

**The rest are help, offered — not rules.** Claude Code lists them with their
descriptions; reach for one when its subject is what you are actually doing, or when asked.
None is a gate, and none needs a reason to be skipped.

A skill that keeps volunteering where this project has already decided the question can be
muted — `skillOverrides` in `.claude/settings.json`, and `agent-harness` says which value to
use. Record WHY next to the mute; a silent mute reads as an accident.

**Where a skill and this project disagree, the project wins and the difference is
deliberate.** Read a skill for what has not been decided here yet, not to reopen what has.

## Documentation map — exactly these files (`docs-flow` roles)

| Role | File |
|---|---|
| Product explanation | `docs/APPLICATION.md` _(created by the design flow)_ |
| System explanation | `docs/ARCHITECTURE.md` _(created by the design flow)_ |
| Decision records | `docs/decisions/` |
| Planned work | `docs/BACKLOG.md` |
| How-to / operations | _TODO when infrastructure exists (e.g. `infra/README.md`)_ |
| Agent rules | this file |

## Issue conventions

- Tracker: _TODO `owner/repo`_ — the same value belongs in `.dev-standards.json` →
  `issueFlow.repo`.
- Lanes and owners: _TODO — fill `issueFlow.owners` and replace this with one row per lane:
  the lane, its owner, the files it owns, and the test that routes an item to it. Or state
  that the project has a single lane and the tracker is its work document — `issue-flow`
  allows both._ The org vocabulary is `infra` · `app` · `product`, and a project takes the
  subset it needs; `issue-flow` says what each owns, and its
  `references/adopting-a-lane.md` is the order to introduce one in. **A lane the agent file
  does not explain is a label a session has to guess at** — this row is what makes it real.
  A lane is either `"lane": "username"` or `"lane": { "owner": "…", "contributors": ["…"] }`;
  contributors are a note of who works there, never a second assignee.
- Priorities: `P0`/`P1`/`P2` (override in `issueFlow.labels.priorities` if this project
  names them differently).

## Prototype conventions

_Nothing is stated here yet, so this project has not adopted `prototype-flow` and is
worked without it. Adopting it means two things: replace every TODO below (the skill's
`references/adopting.md` gives the order), and move this line up into *Skills*, beside the
two invoked as a matter of course: "`prototype-flow` — when a request would change what a
user sees or does: say which step the item is at, or in one line why it needs no
prototype." To decline, state `none` with the reason and delete the rest._

- Mode: _TODO — `hosted` · `local` · `none` with a reason. No mode is chosen while this
  TODO stands._
- Where prototypes live: _TODO — the directory (conventionally `prototype/`) and the
  product tree it lies over._
- Commands: _TODO — create · run · look · remove, one line each, as typed here._
- Addresses: _TODO — the local one; for `hosted`, the form of a prototype's address, the
  master prototype's and the entry page; the board, if there is one._
- Who accepts: _TODO — the item's owner, unless someone else is named here._
- Step labels: _TODO — the four names as the tracker has them. The skill's
  `references/adopting.md` carries four example entries to paste into
  `docs/issues-seed.json`; the names there, here and in `prototypeFlow.steps` are the same._
- What needs no prototype here: _TODO — beyond a fix and work that leaves what its user
  meets unchanged._

The same values go into `prototypeFlow` in `.dev-standards.json`, which is what the tooling
reads (`scripts/prototype-links.mjs`, the hooks); where the two differ, this file wins.

## Invariants (violating any of these has caused real incidents)

_Empty on purpose. A line is added only when forgetting it would cause a real incident —
see `docs-flow` → "The always-loaded agent file"._

## Working agreement

- Language: _TODO — the language of the conversation and the language of the artifacts are
  two separate choices. State both (e.g. "reply in X; code, comments, commits and docs stay
  in English")._
- Verify locally before claiming done; close items with evidence (`issue-flow`).
- _TODO once a build/test loop exists: list the exact commands here (build, test, lint,
  run) — the most valuable lines this file can carry; without them an agent spends steps
  rediscovering the loop every session._
- Commit and push only when asked.
