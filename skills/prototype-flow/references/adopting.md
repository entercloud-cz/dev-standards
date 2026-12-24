# Adopting the flow

A project has **adopted** the flow when its agent file states a prototype mode of `hosted`
or `local` — that one statement is all this skill reads. `none` with a reason is the
explicit way out, and the skill is then silent. Stating nothing leaves it open: the project
is worked as before, and a session may say so once.

Adopting is the project's decision. Lay these steps out when asked how; never start them
unasked. Each one changes only the project's own files. Steps 1–4 are the adoption; 5–8
are taken when their moment comes.

## 1. Write the *Prototype conventions* section of the agent file

One short section beside the issue conventions. It states:

- **the mode** — `hosted` or `local`; the skill's table of the two says which fits. Hosted
  needs a hosting environment, an identity that deploys and a sign-in in front; local
  needs nothing beyond the repository;
- **where prototypes live** — the directory (conventionally `prototype/`) and the product
  tree it lies over;
- **the commands** — create, run, look, remove: one line each, as they are typed here;
- **the addresses** — the local one; in hosted mode the form of a prototype's address, the
  master prototype's, the entry page, and the board where there is one;
- **who accepts** — the item's owner unless the project names someone else;
- **the step labels** — the four names as the tracker has them, or how the step is
  recorded where the tracker has no labels;
- **what needs no prototype here** — the project's own cases beyond a fix and work that
  leaves what its user meets unchanged;
- in hosted mode, **the form of a prototype's branch** — it is what tells a push that
  deploys from one that does not;
- any **departure** from this skill, with its reason. Where the two disagree the project
  wins, but only what is written down can win.

## 2. Put the same values into `prototypeFlow`

The section is what people and sessions read; the tooling reads a `prototypeFlow` block in
`.dev-standards.json` — the project's own, kept by `update`. Write both in one change, and
change both together afterwards. **Where they differ the agent file wins**: say so and
correct the block. A block without the section is not adoption — the hooks would speak in
a project whose sessions were told nothing.

```json
"prototypeFlow": {
  "mode": "hosted",
  "dir": "prototype",
  "branchPrefix": "proto/",
  "commands": { "new": "…", "serve": "…", "look": "…", "remove": "…" },
  "localUrl": "http://localhost:4321/",
  "hosted": { "url": "https://{slug}.prototypes.example", "entry": "/", "master": "https://master.prototypes.example", "workflow": "prototype.yml" },
  "board": "https://…",
  "steps": { "plan": "stage/plan", "prototype": "stage/prototype", "implementation-plan": "stage/implementation-plan", "implementation": "stage/implementation" }
}
```

Every value above is an example the project replaces.

| Key | What it is for |
|---|---|
| `mode` | `hosted`, `local` or `none` — and `none` needs a `reason` beside it, which is what the command then answers with |
| `dir` | the prototype directory, as a relative path inside the repository. **Default `prototype`.** An edit inside or outside it is what the wrong-side warning compares with the branch |
| `manifests` | where the manifests are, when not directly in `dir` (it follows `dir` by default) — likewise relative and inside the repository |
| `shadowsUnder` | only where the project's manifests key their shadows from a product directory instead of the repository root: that directory (`web` for a key such as `list.html`). Absent, keys are paths from the root, as `manifest.md` has them |
| `branchPrefix` | **default `proto/`**: a branch named prefix + slug is that prototype's branch, and in hosted mode only such branches and the default branch deploy. Any other branch is matched to a prototype by the item number that leads its name or one of its path segments (`14-…`, `fix/14-…`); where two prototypes match, none is assumed |
| `commands` | the conventions' create, run, look and remove as `new`, `serve`, `look`, `remove` — the command lines as typed. `serve` is printed with the closing links, `remove` at the start of a session on a branch named for an item that has a prototype |
| `localUrl` | the local address; `{slug}` is replaced where it appears |
| `hosted.url` | required in hosted mode, and must contain `{slug}` — the form of a prototype's address |
| `hosted.entry` · `hosted.master` · `hosted.workflow` | the entry page's path; the master prototype's address — stated whenever the master prototype is deployed, because the tooling never derives it from a slug; the workflow file whose run `links --wait` follows |
| `board` | the board's address, where the project has one |
| `steps` | an ordered map from step to the label that marks it. Keys and labels are the project's; nothing reads them but a lookup from an item's labels to its step |

Links to the item and the pull request are built from `issueFlow.repo`. With no block,
`links` and `status` refuse by name and every hook stays silent; `check` says nothing about
an absent block and fails on a malformed one — which would otherwise silence the hooks
unseen.

## 3. Add the trigger line

A skill is offered at the model's discretion; a rule that must apply needs its line in the
agent file, beside `issue-flow`'s — for example: "`prototype-flow` — when a request
would change what a user sees or does; say which step the item is at, or in one line why
no prototype is needed." A project that states `none` carries no such line.

## 4. Create the four step labels

One per step, named as the project names its labels (for example `stage/plan`,
`stage/prototype`, `stage/implementation-plan`, `stage/implementation`). Four, and no fifth
for an approval or a review. Where the project uses the seeding tool (`issue-flow`), they
are four entries pasted into `labels` of its issue manifest, and the seeder creates them —
the names, colours and descriptions below are examples:

```json
{ "name": "stage/plan", "color": "ededed", "description": "Step 1 — the plan is being written in the item" },
{ "name": "stage/prototype", "color": "c5def5", "description": "Step 2 — a working prototype on invented data, until its owner accepts it" },
{ "name": "stage/implementation-plan", "color": "bfd4f2", "description": "Step 3 — the implementation plan, written from the accepted prototype" },
{ "name": "stage/implementation", "color": "1d76db", "description": "Step 4 — being built; the implementing change deletes the prototype" }
```

Otherwise create them as the project's other labels were made. The names in the tracker,
in `steps` and in the conventions are the same names. Items already open get the label of
the step they are really at, or none. (The seeder never deletes a label: a project that
later leaves the flow removes them from the manifest and from the tracker itself.)

## 5. Copy a starting point when its moment comes

Three files beside this one are skeletons: copied into the project once, on invitation,
and the project's own from that moment — adapt the copy, never the reference, which is
hash-checked. Each marks what the project must state with `ADAPT`.

- **`cli.mjs`** — the project's one command: `new`, `serve`, `look`, `rebase`, `check`,
  `remove`, keeping the manifest's three rules. The first prototype copies it **into the
  prototype directory** (conventionally `prototype/cli.mjs`), in either mode. Adapt its
  `ADAPT` block — the product tree the overlay lies over, the port, the runtime's own
  files, the fixtures directory (it hands that name to the runtime), the reserved slugs —
  then name `node <dir>/cli.mjs new` · `serve` · `look` · `remove` in the
  conventions and in `commands`, and make `node <dir>/cli.mjs check` a check of the project.
- **`runtime.mjs`** — the local runtime for a product made of pages: one process, the
  overlay, fixtures, the marker, "not implemented" for writes. Copied beside `cli.mjs`,
  which starts it. Both sit inside the overlay as the runtime's own files — named in the
  command's `OWN_FILES`, never claimed by a manifest, never shadowable. **A product that is
  not pages** replaces `serve` with its own entry point and drops `runtime.mjs`
  (`local.md`); the rest of the command stays.
- **`hosted-workflow.yml`** — hosted mode: deploy on push, one pull-request comment kept
  up to date with the address, removal on branch delete, the weekly sweep. Copy it to the
  project's workflows directory once the environment exists (step 6); the deploy script it
  calls is the project's, and its branch form and address must equal `branchPrefix` and
  `hosted.url`; the sentence about the sign-in that follows an announced address is the
  project's too (`ANNOUNCE_NOTE`, empty by default). **It must be on the default branch**:
  a delete event runs the workflow from there, so until it is merged no removed branch
  removes its prototype. **`hosted.master` is stated whenever the master is deployed** —
  the shared script never derives it — and no branch may take the master's slug: the
  workflow fails such a push and ignores such a delete.

**A project that already has prototypes and a command of its own keeps both** — the
starters are for a project that has neither. What it adds is the standard's fields: the
shared script reads the fields of `manifest.md` and nothing else, so a manifest with
another name for the item, or with its files spread over fields of its own, is listed as
`unreadable`, with the missing field named. The project's command writes `item` and
`files` (every file the prototype claims, from the repository root) **beside** the fields
it already has — a project's own fields stay, and so do the things that read them. Where
its shadows are keyed from a product directory, it states that directory once as
`shadowsUnder` instead of rewriting the keys. Existing manifests gain the two fields in
the same change — `status` shows when none is left unreadable. Its own listing and
address commands then give way to `links` and `status`.

## 6. Hosted mode only: the environment first

Create the hosting environment from `hosted.md` — and its platform reference, where there
is one — **before** the agent file says `hosted`. A mode stated ahead of its environment
sends people to an address that is not there. Until it exists the project states `local`:
hosted mode keeps the local loop, so nothing built meanwhile is wasted.

## 7. Wire the hooks — optional

`hooks.json` beside this file is the fragment that makes the links arrive unasked. Merge
its entries into the `hooks` of the project's shared `.claude/settings.json`, adding to
any event the project already hooks rather than replacing it. Hooks from every settings
file merge, so a person's own keep running; a colleague's machine runs the project's once
they accept the workspace trust dialog. All five call the one script:

| Entry | What arrives |
|---|---|
| `SessionStart` | on a prototype's branch: which prototype, its item, owner, age, addresses, stale shadows; on a branch named for an item that has a prototype: the same, and the files the implementing change deletes — if this branch implements the item, which the item's step says |
| `PostToolUse` on `Bash`, filtered to a push, in the background | after a push Claude made: the links — in hosted mode the deploy's result, or its failing job and step, when it ends |
| `PostToolUse` on `Edit\|Write` | once in a session: the wrong-side warning — product code edited on a prototype's branch; in hosted mode also a prototype's files edited on another branch |
| `UserPromptSubmit` | a push made by hand — no event fires for one, so the next prompt notices that the branch's upstream moved |
| `Stop` | the closing links, when the turn changed a prototype and its last message names no address |

- **`Stop` is the only entry that continues a turn** — once, guarded against looping. A
  project that would rather be reminded than interrupted leaves it out; the session's own
  discipline still closes with the links.
- **The script is silent wherever it has nothing to say**: no block, mode `none`, a
  malformed block, any error. It always exits 0 and never blocks a command, so wiring it
  costs a project that has not adopted nothing.
- **It keeps its memory in the git directory**, never in the work tree.

`agent-harness` has the reasons for each choice of event.

## 8. Write the lifecycle after the first run, not before

The project's own description of how a change travels here — in its README or its how-to
document (`docs-flow`) — is written **after** one change has gone through all four steps,
from what that run showed: the commands as they were actually typed, how long a deploy
took, what was awkward. Written beforehand from this skill, it describes a process nobody
has yet followed, and is wrong in the places that matter.

## Leaving

State `none` with the reason in the section and in the block, and remove the trigger line.
Prototypes still in the repository are built or removed first — a mode of `none` with a
master prototype behind it is a list nobody is told to look at.
