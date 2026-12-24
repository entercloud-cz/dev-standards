---
name: prototype-flow
description: Takes a change a user will see or use through four steps — plan, prototype, implementation plan, implementation — so that a working prototype on invented data is accepted before anything is built for real. Use when a request would change what a user sees or does (a new screen, command, report or module, a changed flow), when building, showing, accepting or removing a prototype, when writing the implementation plan after one, and when asked which prototypes are running or which step an item is at.
---

# Prototype flow

A plan is agreed by people who each picture something different, and the difference shows
after the build, when it costs most. A working prototype the owner can use shows it first.

The project's specifics are the **Prototype conventions** section of its agent file: the
mode, where prototypes live, the commands (create, run, look, remove), the addresses, who
accepts, the step labels, what needs no prototype here. The tooling reads the same values
from `prototypeFlow` in `.dev-standards.json`; the two change together, and where they
differ the agent file wins — say so, and correct the block. With the section but no block,
or no script: follow the agent file, compose nothing it does not state, and offer once to
add the block. Where the project and this skill disagree, the project wins. Where the flow
is not adopted, an explicit request for a prototype still wins: build it the plain way,
without the flow's ceremony (adopting is `references/adopting.md`). The mode decides:

- **`hosted` or `local`** — the project has adopted the flow, and the rest applies.
- **`none`, with its reason** — decided against. Stay quiet: no offer, no step mentioned.
- **Nothing stated** — not adopted. Work the request the way the project works today. At
  most once in a session, one line may say what is missing and how to settle it ("no
  *Prototype conventions* in the agent file — add one, or state `none` with a reason").
  Never block on it, never wait for it, never say it twice.

## The four steps

A change a user can see goes through four steps, in order. The user is whoever meets the
change: at a screen, typing the command, reading the report, calling the module.

1. **Plan** — in the item: who it is for, what they see and do, what is out of scope, what
   data it needs, and the examples that will say it is done.
2. **Prototype** — working, on invented data, for the item's owner to open and use;
   accepted when it shows the plan. What it taught goes into the plan or spec (`docs-flow`).
3. **Implementation plan** — written **after** the prototype and **from** it: the contract
   its fixtures set, data and migrations, files, pull requests in order, the check for each
   example, and the prototype files the build deletes (`references/implementation-plan.md`).
4. **Implementation** — the project's normal path; it deletes the prototype's files.

**All four** for a new screen, command, report or module, a new region of one, a changed
flow. **No prototype** for a fix, or for backend or infrastructure work that leaves what
its user meets unchanged — a new endpoint another team calls, or a module's new interface,
is a visible change. One obvious visible edit (`issue-flow`'s trivial) needs none either;
say so. Skipping is one sentence on the item ("no prototype: backend only"), never silence:
a silent skip cannot be told from a forgotten step. A plan is owed when `issue-flow` asks.

**Each item carries its step as one label**, moved when the item moves, so a board can be
drawn from the tracker. The label names are the project's (for example `stage/plan`,
`stage/prototype`, `stage/implementation-plan`, `stage/implementation`).

**No step waits for a second person.** The item's owner writes the plan, accepts the
prototype and moves on: a wait at every step costs more than it catches. In a session the
user is the item's owner unless the conventions name who accepts; then that person's word is
what is recorded, and the plans still wait on nobody else. Both plans are shown to the owner
and waited for (`issue-flow`) — the owner is no gate. Never add an approver, a reviewer, a
sign-off or a step label for one; `issue-flow`'s review before closing is a check the
session runs, not a person to wait for, and it still holds. A gate a project wants goes in
its agent file; what its default branch requires is untouched.

## Where a prototype lives

**In the repository, apart from the product** — conventionally in `prototype/` — as an
**overlay**: a new file is new, a same-named file **shadows** the product's, and a
prototype never edits a product file. Each prototype is claimed by a **manifest**
(`references/manifest.md`): its files, item and spec, and what each shadow was copied from:

- accepted prototypes merge into the **master prototype** — the default branch, deployed
  or run locally. **An unbuilt prototype ages in view** there: its age is shown wherever
  prototypes are listed, never hidden — the intended pressure to build it or remove it;
- a prototype cannot ship by accident — provided the product's build, package and image
  never read that directory; the project makes that a check;
- the implementing change deletes exactly what the manifest claims: one remove command.

**A fixture is a second implementation of a contract, and the implementation is built to
it**: its shape is what the build must return. Logic the real system has not got is never
taught to a fixture — it would prove something that is not true.

Starters in `references/`, copied once on invitation, then the project's own: `cli.mjs`
(one command), `runtime.mjs` (runs pages locally), `hosted-workflow.yml` (deploy, removal).

## Two modes — the project's choice, stated once

| | `hosted` (`references/hosted.md`) | `local` (`references/local.md`) |
|---|---|---|
| Fits | a web product whose audience is not at the developer's desk | a CLI, a library, a script, a desktop or on-premises tool, an infrastructure module, a service with no page — or any project that will not pay for hosting |
| Shown by | a link: pushing the prototype's branch gives it its own address behind the company sign-in | the **look-list**, with the one command that runs it |

In both, **one command creates a prototype and one runs it**, with no credential, database
or network — hosted mode keeps this local loop; the hosted app is for showing — and the data
is **invented**: nothing real is reachable. With no screen, a prototype is the smallest
runnable thing the owner can *use*: a command with real flags and invented output, a stubbed
API, a report from fixtures, a module planned against nothing (`references/local.md`).

## The look-list and acceptance

The **look-list** is the screenshots, recording or terminal transcript of **the plan's
examples**, one entry each, made by the project's look command and recorded on the item and
on any pull request, with the one command that runs the prototype. **In local mode, showing
a prototype is the look-list**: saved where the conventions say and claimed by the manifest.
Missing, or older than the prototype: make it first, then show it — never offer to.

**Acceptance is the owner's word on the item** that the prototype shows the plan, with the
link (hosted) or the look-list (local); the session never accepts for the owner. The
prototype's pull request refers to the item without closing it; the implementing one does.

## What the session does without being asked

**One command answers "where is it?"** — never assemble an address by hand.
`node scripts/prototype-links.mjs links`: the branch's prototype, addresses, run command,
item, pull request and board (`--wait` follows a deploy to its result). `status`: every
prototype's owner, item, age and stale shadows; `--online` adds its step and what is live.

- **On a request**: recognise a visible change, say which step the item is at, and offer the
  prototype path — or name in one sentence why none is needed.
- **On agreement**: file or find the item, create the prototype with the project's command,
  start it, and give the local address or the command to try.
- **Before showing**: open it yourself — the page in a browser (`browser-check`), the
  command's output — and fix what is plainly broken. Show **what was seen**: the screenshot,
  or the printed lines pasted as a block (a summary shows nothing), with the run command.
- **On acceptance**: record it on the item with the link or look-list, move the step label,
  draft the implementation plan from the prototype, and put it to the owner before building.

The rest arrives by itself where the project has wired `references/hooks.json` (hooks, and
the model for each step: `agent-harness`); elsewhere the session runs the command itself:

- **starting on a prototype's branch**: the prototype, its item, owner, age, addresses and
  the command that runs it, what is stale, its step (`status --online`). A branch named for
  the item is the build only if that step says so — then its files go: say if any remain;
- **after a push, by Claude or by hand**: the links — in hosted mode the deploy's result
  (`links --wait`), or a failed deploy's failing step;
- **on the wrong side** — product code edited on a prototype's branch, or in hosted mode a
  prototype's files on any other branch — one warning, once, never a refusal;
- **closing a turn that changed a prototype**: the links again, so nobody scrolls for one.
