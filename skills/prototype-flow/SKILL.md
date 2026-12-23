---
name: prototype-flow
description: Takes a change a user will see or use through four steps — plan, prototype, implementation plan, implementation — so that a working prototype on invented data is accepted before anything is built for real. Use when a request would change what a user sees or does (a new screen, command, report or module, a changed flow), when building, showing, accepting or removing a prototype, when writing the implementation plan after one, and when asked what is running or which step an item is at.
---

# Prototype flow

A plan is agreed by people who each picture something different, and the difference
surfaces after the build, when it costs most. A working prototype the owner can use — a
page, a command, a report, a module's plan — moves that discovery in front of the build.

The project's specifics are the **Prototype conventions** section of its agent file
(`CLAUDE.md`, `AGENTS.md`): the mode, where prototypes live, the commands (create, run,
look, remove), the addresses, who accepts, what needs no prototype here. Where it and this
skill disagree, the project wins. What it states decides what this skill does:

- **`hosted` or `local`** — the flow below applies.
- **`none`, with its reason** — the project decided against prototypes. Stay quiet: no
  offer, no mention of steps.
- **Nothing** — the project has not adopted the flow. Say so in one line the first time a
  visible change comes up, then work the request the way the project works today. Never
  block on it, never wait for it.

## The four steps

A change a user can see goes through four steps, in this order. The user is whoever meets
the change: the person at the screen, the operator typing the command, the reader of the
report, the team calling the module.

1. **Plan** — in the item: who it is for, what they see and do, what is out of scope, what
   data it needs, and the examples that will say it is done.
2. **Prototype** — working, on invented data, for the item's owner to open and use. It is
   accepted when it shows the plan; what it taught goes back into the plan or the spec.
3. **Implementation plan** — written **after** the prototype and **from** it: the contract
   its fixtures set, data and migrations, files, pull requests in order, the check for each
   example, and the prototype files the build deletes (`references/implementation-plan.md`).
4. **Implementation** — the project's normal path. The implementing change deletes the
   prototype's files.

**All four** for a new screen, command, report or module, a new region of one, a changed
flow. **No prototype** for a fix, backend-only work or infrastructure — whatever leaves
what a user meets unchanged — and a plan only when `issue-flow` already asks for one.
Skipping is one sentence said out loud ("no prototype: backend only"), never silence: a
silent skip cannot be told from a forgotten step.

**Each item carries its step as one label**, moved when the item moves, so a board can be
drawn from the tracker. The label names are the project's (for example `stage/plan`,
`stage/prototype`, `stage/implementation-plan`, `stage/build`).

**No step waits for a second person.** The item's owner writes the plan, accepts the
prototype and moves on — deliberately: a wait at every step costs more than it catches.
In a session the user is the item's owner, so showing them the plan (`issue-flow`) or the
prototype is no gate. Never add an approver, a reviewer, a sign-off or a step label for
one; a project that wants a gate adds it in its own agent file. Nor does the flow remove
one: what the default branch already requires of a merge still holds.

## Where a prototype lives

**In the repository, apart from the product** — the directory the conventions name
(conventionally `prototype/`) — as an **overlay**: a new file is new, a same-named file
**shadows** the product's. A prototype never edits a product file; to change one it
shadows it. Each prototype is claimed by a **manifest** (`references/manifest.md`): its
files, its item, its spec, and what each shadow was copied from. So:

- accepted prototypes merge and accumulate into the **master prototype** — the default
  branch, deployed or run locally — where what is accepted but unbuilt is seen together;
- a prototype cannot ship by accident: the product's build never reads that directory;
- the implementing change knows exactly what to delete: the project's remove command
  takes out what the manifest claims, and nothing else.

**A fixture is a second implementation of a contract, and the implementation is built to
it.** A prototype may show what the real system cannot answer yet; the fixture's shape is
then what the build must return. Logic the real system has not got is never taught to a
fixture — it would prove something that is not true.

**An unbuilt prototype ages in view.** Its age is shown wherever prototypes are listed,
never hidden: that is the intended pressure to build it or remove it.

## Two modes — the project's choice, stated once

| | `hosted` (`references/hosted.md`) | `local` (`references/local.md`) |
|---|---|---|
| Fits | a web product whose audience is not at the developer's desk | a CLI, a library, a script, a desktop or on-premises tool, an infrastructure module, a service with no page — or any project that will not pay for hosting |
| Shown by | a link: pushing the prototype's branch gives it its own address behind the company sign-in | the **look-list**, with the one command that runs it |
| Needs | a hosting environment, an identity that deploys, a sign-in in front | nothing beyond the repository |

In both, **one command creates a prototype and one runs it**, needing no credential, no
database and no network — hosted mode still has this local loop; the hosted app is for
showing. The data is **invented**: nothing real is reachable from a prototype.

With no screen, a prototype is the smallest runnable thing that lets the owner *use* the
change: a command with its real flags and invented output, an API answered by a stub, a
report rendered from fixtures, a module planned against nothing (`references/local.md`).

## The look-list and acceptance

The **look-list** is the screenshots, recording or terminal transcript of **the plan's
examples**, one entry per example, produced by one command and attached to the pull
request and the item — with the one command that lets anyone else run the prototype.

**Acceptance is the owner's word on the item** that the prototype shows the plan, recorded
with the link (hosted) or the look-list (local). The session builds and looks; it never
accepts for the owner. Accepted, the prototype merges into the master prototype.

## What the session does without being asked

- **On a request**: recognise a visible change, say which step the item is at, and offer
  the prototype path — or name in one sentence why none is needed.
- **On agreement**: file or find the item, create the prototype with the project's command,
  start it, and give the local address or the command to try.
- **Before showing**: open it yourself — the page in a browser, the command's output —
  fix what is plainly broken, then show it with the screenshot or transcript.
- **After a push in hosted mode**, whoever pushed: find the deploy's result and hand over
  the address, the pull request and the item — or a failed deploy's failing step.
- **Starting on a prototype's branch, or asked what is running**: say which prototype, its
  item, step, owner, age and address, and what is stale — from manifests and tracker.
- **On acceptance**: move the step label, record the acceptance on the item with the link
  or look-list, and draft the implementation plan from the prototype.
- **When implementing**: name at the start the prototype files the change must delete, and
  say at the end if any are still there.
- **On the wrong side** — product code edited on a prototype's branch, or the reverse —
  say so once. A warning, not a refusal.
- **Closing any turn that created or changed a prototype**: give the links again —
  address, pull request, item. Nobody should have to scroll for an address.

## What this leans on

`issue-flow`: filing the item, the rules both plans follow, closing with evidence.
`browser-check`: the fixtures, and looking at pages. `docs-flow`: a prototype is not a
document and creates none. `agent-harness`: which model does which step.
