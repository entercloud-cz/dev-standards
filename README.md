# dev-standards

Shared engineering standards for **entercloud-cz**. This repo is the **source of truth**
for the parts of our working agreement that are not specific to any one product:

| What | Where | Consumed as |
|---|---|---|
| `issue-flow` skill — every request is filed before it is worked, a non-trivial one is planned before code and reviewed before closing, each is closed with evidence | `skills/issue-flow/` | `.claude/skills/issue-flow/` |
| `docs-flow` skill — which document holds what, and how to write into it | `skills/docs-flow/` | `.claude/skills/docs-flow/` |
| `app-design` skill — the order of design artifacts for a new web application, and the discipline that keeps a design honest | `skills/app-design/` | `.claude/skills/app-design/` |
| `design-brief` skill — elicit the design brief and let the user choose the visual direction from rendered variant boards, before any styling | `skills/design-brief/` | `.claude/skills/design-brief/` |
| `frontend-design` skill — graphic design of UIs, applied inside the direction `design-brief` records; vendored verbatim from [anthropics/skills](https://github.com/anthropics/skills) (Apache 2.0, see its `NOTICE`) | `skills/frontend-design/` | `.claude/skills/frontend-design/` |
| `azure-deploy` skill — Azure architecture and deployment discipline: Bicep layering, the two-pipeline ownership split, secret flows, GitHub Actions shape | `skills/azure-deploy/` | `.claude/skills/azure-deploy/` |
| `db-migration` skill — schema-change discipline: guarded idempotent migrations, expand/contract, isolation seams | `skills/db-migration/` | `.claude/skills/db-migration/` |
| `browser-check` skill — **opt-in** browser verification: fixture server + Playwright page checker, instantiated into a project only on invitation; stands alone since v2.0.0, when the vendored `webapp-testing` left (CLAUDE.md → decisions) | `skills/browser-check/` | `.claude/skills/browser-check/` |
| `prototype-flow` skill — **opt-in per project**: a visible change goes plan → prototype → implementation plan → implementation, with a hosted or a local prototype; carries a hooks fragment and starters (prototype command, local runtime, deploy workflow) a project copies on invitation | `skills/prototype-flow/` | `.claude/skills/prototype-flow/` |
| `native-first` skill — build with what a template or framework already ships, and adapt it through its own extension points | `skills/native-first/` | `.claude/skills/native-first/` |
| `agent-harness` skill — configuring Claude Code itself: quieting a skill, scoping one to files, pre-flight hooks, what to delegate and on which model (with starting-point subagents), shared vs local settings | `skills/agent-harness/` | `.claude/skills/agent-harness/` |
| Tooling — `seed-issues.mjs` (manifest-driven issue seeding), `sync-backlog-index.mjs` (the deterministic reserve block, and `--emit` for the live tracker view) and `prototype-links.mjs` (where a prototype is: its addresses, item, pull request and step — as a command and as the hooks that hand them to a session) | `scripts/` | `scripts/` |
| Reusable drift-check workflow | `.github/workflows/dev-standards-check.yml` | `uses:` from a consumer workflow |
| Reusable backlog workflow — reserve-block report + live lane view, both into the run summary; it never fails a run | `.github/workflows/dev-standards-backlog.yml` | `uses:` from a consumer workflow (starter caller written by `init`) |

**Two of these are the working agreement; the rest are help.** `issue-flow` and `docs-flow`
are invoked as a matter of course (`prototype-flow` joins them only in a project that adopts
it). Everything else is reached for when its subject is what
you are actually doing — none of them is a gate, and skipping one needs no justification.
The starter agent file `init` writes says this in the form a project can edit.

Issue and PR templates are **not** here — GitHub distributes those itself from
[`entercloud-cz/.github`](https://github.com/entercloud-cz/.github), so that repo is the only
place they can be true. Keeping a copy here as well would be the duplication the `docs-flow`
skill exists to prevent.

Nothing here names a repository, a person, a label or a file path of a specific project.
Each consumer keeps its own vocabulary in **`.dev-standards.json`** (tooling config) and in
its **agent file** (`CLAUDE.md` / `AGENTS.md` — the ownership map, label meanings, commands).
That separation is what makes these reusable.

**Editing this repo?** Read [CLAUDE.md](CLAUDE.md) first — the invariants, the bar for
adding anything, the decisions already taken and the failure modes the first release
exposed.

## Starting a new project

```bash
mkdir my-app && cd my-app
npx github:entercloud-cz/dev-standards init
```

`init` initializes git if needed, vendors the standards, and writes starter files —
the agent file with the two working-agreement trigger lines, the work document with its generated-block
markers, an issue manifest with the org-default labels, the drift-check workflow and a
commented CODEOWNERS — **only where absent**, which also makes it the way to adopt the
standards into an existing repository. From that moment the starter files are the
project's own (only `.claude/skills/` and `scripts/` stay vendored). `init` prints the
remaining manual steps, including `/reload-skills` for a session that was already open
when the skills arrived.

## Using it in an existing project

```bash
npx github:entercloud-cz/dev-standards install
```

That copies the skills and scripts into the project and writes `.dev-standards.json`
recording the source, the version and a hash per file. Then:

1. Fill in the `issueFlow` block of `.dev-standards.json` — at minimum `repo`, `owners`
   if the project has lanes, and `labels.priorities` (ordered, most-urgent first) if the
   project's priority labels are not the conventional `P0`/`P1`/`P2`. The `track/`,
   `size/`, `area/` and `needs/` label **prefixes** are the org-wide grammar the tooling
   relies on; the names behind them are the project's own.

   A lane is either `"lane": "username"` or `"lane": { "owner": "…", "contributors": […] }`
   — the short form keeps meaning *owner, no contributors*, and contributors are a record of
   who works there, never a second assignee. `crossLaneLabel` names the track used for work
   that genuinely spans lanes (default `both`); rename it only if you are willing to
   relabel the open items that carry it.

   `installedAt` is written by the CLI on every install and update, so it dates the copy
   you have, not the first one.

   **`infra` · `app` · `product` is the org's lane vocabulary** — what each owns is in the
   `issue-flow` skill, and a project adopts the subset it needs (one lane, or one lane per
   repository, are both fine). Introducing one is more than a label: the order to do it in,
   and when to refuse, is `issue-flow`'s `references/adopting-a-lane.md`.
2. Add the drift check to CI (below).
3. Tell the agent file that these files are **vendored**: do not edit them here, send the
   change upstream.

**Why vendored copies rather than a submodule or a global install**, and what that costs:
[CLAUDE.md → Decisions already taken](CLAUDE.md#decisions-already-taken).

## Adopting the prototype flow

`prototype-flow` is opt-in: a project that states nothing keeps working as it does today,
and `check` says nothing about a block that is not there. To adopt it:

1. Run `update` (below) to receive the skill and `scripts/prototype-links.mjs`.
2. Fill in the *Prototype conventions* section of the agent file (`init` writes it as TODO
   rows; an older agent file gains it by hand): the mode (`hosted` or `local`), where
   prototypes live, the commands to create, run, look and remove one, the addresses, who
   accepts a prototype, the step labels, and what needs no prototype here.
3. Put the same values into a `prototypeFlow` block of `.dev-standards.json` — that is what
   the tooling reads. The two change together; where they differ the agent file wins.
   `check` fails on a malformed block, because a malformed block silently disables every
   hook that reads it.
4. Add the trigger line for `prototype-flow` beside `issue-flow`'s — the starter agent
   file carries it in that section's note, as text to move up.
5. Create the four step labels: the skill's `references/adopting.md` has four example
   entries to paste into `docs/issues-seed.json` where the project seeds its tracker from
   it. No starter carries them, so a project that declines has nothing to clean up. Their
   names are the project's own, and are the same in the tracker, in `prototypeFlow.steps`
   and in the conventions.
6. For `hosted`, create the environment from the skill's `references/hosted.md` — before
   the agent file says `hosted`.
7. Copy the starters the project needs from the skill's `references/`: `cli.mjs` (the one
   command) and, for pages, `runtime.mjs` (the local runtime) into the prototype directory;
   `hosted-workflow.yml` (deploy and removal) into the workflows directory, merged to the
   default branch. Each is adapted where it says `ADAPT`, and is the project's own from
   then on.
8. Optionally merge the skill's `references/hooks.json` into the shared
   `.claude/settings.json`: the links then reach a session by themselves — at its start on a
   prototype's branch, after a push, at the end of a turn that changed a prototype.
9. Write the lifecycle into the project's own README **after** one change has gone through
   all four steps, from what that run showed — not from the skill.

From then on `node scripts/prototype-links.mjs links` answers "where is it?" for the
current branch and `status` lists every prototype with its owner, item and age.

`none` with a reason, in the section and in the block, is the explicit way out — the skill
and the tooling then stay quiet. The skill's `references/adopting.md` carries the same
steps, with the block's keys, for a session, since consumers do not vendor this README.

## Updating a consumer

```bash
npx github:entercloud-cz/dev-standards update          # to the latest
npx github:entercloud-cz/dev-standards#v1.2.0 update   # to a specific version
npx github:entercloud-cz/dev-standards check           # verify, no network
```

`update` rewrites only what the CLI owns in `.dev-standards.json` (source, version, date,
file hashes); every other top-level block — `issueFlow`, `prototypeFlow`, anything the
project adds — is the project's own and is kept as it stands. A file that
disappeared upstream is deleted if it is still unedited (an edited one is kept and
reported), and the lines in the project that still name it — a trigger line, a
`skillOverrides` entry, a script call — are listed as `file:line`. Run it in a Claude Code
session and ask Claude to act on that list; the diff is what you review.

### CI

```yaml
name: dev-standards
on:
  push: { branches: [main] }
  pull_request:
jobs:
  standards:
    uses: entercloud-cz/dev-standards/.github/workflows/dev-standards-check.yml@main
```

Name the caller file `dev-standards.yml` (what `init` writes) so the check's origin is
readable in the repo and in PR checks; the reusable job itself displays as
`dev-standards check` whatever the caller is named. An existing consumer renames its own
caller file — that file is the project's, not vendored, so `update` will not do it.

The check is local and needs no network beyond fetching the CLI — which the workflow pins
to the version in `.dev-standards.json`, so CI executes exactly the release the project
vendored against, never upstream HEAD. It fails when a vendored file differs from the
pinned version — the failure worth catching, because a shared skill edited inside one
consumer gets overwritten by the next `update` and never reaches the other repos.

`check` is a **seatbelt against accidental drift, not a lock**: the hashes live in the
project's own `.dev-standards.json`, so deliberately rewriting a file *and* its hash
passes — and is exactly the kind of change a PR review exists to see. Files a project
adds under `.claude/skills/` are its own and deliberately unchecked.

When a **newer release** exists than the one the project pins, the run stays green but
shows a yellow annotation and a job-summary note with the update command. Green-but-noted
is deliberate: updates are reviewed, never automatic (CLAUDE.md → *Decisions already
taken*) — the note only removes the excuse of not knowing.

## Changing a shared skill or script

1. Change it **here**, on a branch, with the reasoning in the commit. `npm test` runs the
   unit tests of the tooling (`node --test`, offline, no dependencies); the rest of the
   verification before a release is in [CLAUDE.md](CLAUDE.md).
2. Bump `version` in `package.json` and tag: `git tag v1.2.0 && git push --tags`.
   The tag is what a consumer pins, so a release without a tag is not consumable.
3. In each consumer, in a Claude Code session: `npx github:entercloud-cz/dev-standards update`,
   let Claude act on what it lists as still named, review the diff, commit.

Consumers deliberately do not auto-update. A skill governs how work is done; a change to it
should be seen by the person it governs.

## Adding something to this repo

The bar, the invariants and the mistakes already made are in [CLAUDE.md](CLAUDE.md).
Work here is tracked as issues in this repo; file before you work, close with evidence.
