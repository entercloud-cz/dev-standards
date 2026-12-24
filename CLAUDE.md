# CLAUDE.md — working in dev-standards

This repo publishes the **reusable** parts of the org's working agreement: a set of Claude
Code skills and the issue tooling they describe. Consumers **vendor** copies of it; they do
not reference it live.

[README.md](README.md) covers what a consumer does (install, update, check) and how to cut a
release. This file covers what someone **editing this repo** has to know — read it first, and
don't repeat here what README already says.

## The one rule

**Nothing in `skills/` or `scripts/` may name a project** — no repository slug, no username,
no label name, no file path belonging to one product, no domain vocabulary. Consumers keep
that in `.dev-standards.json` (tooling config) and in their own agent file (ownership map,
label meanings, commands).

The bar for adding anything: **would another product in the org use it unchanged?** A
"shared" file that every consumer edits locally is worse than no shared file — `check` then
fails forever and people learn to ignore a red build.

**The one exception is a named org-wide vocabulary** — currently two: the three lanes
`infra`/`app`/`product` (v1.15.0) and the four steps of `prototype-flow`, plan → prototype →
implementation plan → implementation (v2.3.0) — decisions below. Each passes the bar: every
product uses the definitions unchanged, taking the lanes it needs and the steps whole or not
at all. Two conditions keep a vocabulary from becoming the thing the rule forbids: it is
**prose in a skill, never an enumeration in code** (invariant 5 is unchanged — a script that
hard-codes a lane or a step name is still a bug), and **adoption is opt-in**, so no consumer
is made to carry a lane or a step. A project's own
values — which lanes it has, who owns them, which paths and documents they map to, what its
step labels are called, where its prototypes live — stay in `.dev-standards.json` and the
agent file exactly as before. A **conventional default** path may be named as a
default (`docs/specs/` for the normative specs, the way `scripts/lib/config.mjs` defaults
the work document to `docs/BACKLOG.md`); what a given project's lane actually owns is still
the project's to state, and the wording must say which of the two it is.

## Invariants

1. **The vendored payload is declared in `PAYLOAD` in `bin/dev-standards.mjs`**
   (`skills/` → `.claude/skills/`, `scripts/` → `scripts/`). Moving or renaming a payload
   file changes where it lands in every consumer. `update` deletes the old copy only where
   it is unedited and lists what in the project still names it (v2.1.0) — but a skill's
   name is what consumers' trigger lines and `skillOverrides` key on, so renaming a skill
   still breaks each of them until someone acts on that list.
2. **`scripts/` is copied as one unit** because `seed-issues.mjs` and
   `sync-backlog-index.mjs` import `./lib/config.mjs` by relative path. Splitting them
   across payload entries breaks that import in the consumer, not here.
3. **`version` in `package.json` is bumped in the same change as the tag.** The CLI reports
   the package version and `install`/`update` writes it into the consumer's
   `.dev-standards.json`, so a mismatch makes a project look pinned to a version that does
   not exist. (Release steps: README → *Changing a shared skill or script*.)
4. **Config is required, never guessed.** `scripts/lib/config.mjs` throws on a missing
   `.dev-standards.json` or a missing `issueFlow.repo`. Defaulting the tracker repo would
   file issues into someone else's project. The same holds for `prototypeFlow` (v2.4.0): a
   command that needs the block throws by name when it is absent or malformed, and defaults
   only the two conventional values (`dir`, `branchPrefix`). The one place that must not
   throw is `prototype-links.mjs --hook`: a hook runs in every session of every consumer,
   so there a project that has not opted in gets silence and exit 0, not an error.
5. **Never hard-code a lane, a label or a document path.** Derive lanes from the configured
   owners; take paths from config with a conventional default. This is the invariant that
   already broke once — see below.
6. **`check` must stay offline.** It recomputes hashes against `.dev-standards.json`. It is
   a CI gate, so a network dependency would make an unrelated outage look like drift. Since
   v2.4.0 it also validates a `prototypeFlow` block **where one is present** — shape only,
   from the file it already reads; an absent block is not a finding.
7. **A new kind of shared service is a new top-level directory with its own `PAYLOAD`
   entry** — never a subfolder of an existing payload unit, because relative paths inside
   a unit are what land in every consumer (see invariant 1). Per-service docs wait for a
   trigger: a service that outgrows one file earns its own README, and a directory that
   accumulates dev-only invariants earns a nested `CLAUDE.md` — but everything under a
   payload directory ships to every consumer, so either must land in the same change as a
   payload exclusion for dev files in the CLI. Until then, `SKILL.md` and script headers
   are the service's documentation, and dev invariants live here.
8. **`templates/` is distributed but never vendored.** `init` writes its files into a
   consumer once, only where absent — from then on the consumer OWNS them, so they must
   never enter `PAYLOAD`: a hash-checked starter would make `check` fail the moment the
   project fills in its first TODO. (The `.github`-repo gotcha does not apply — these are
   per-project starting points, not community health files GitHub serves org-wide.)

## Gotchas (learned the hard way, 2026-08-06)

- **Grepping for repository names does not prove a file is generic.** After a clean grep the
  scripts still described lanes as `track/app`/`track/infra`, pointed at `CLAUDE.md` by
  filename, and called the reserve "the P2 reserve" — `P2` is a label a project chooses, not
  a concept. Read the prose, not just the identifiers. (Since v1.15.0 the three lane names
  are deliberate **in a skill**. In a script they are still exactly this bug.)
- **The bug a grep would never have found:** `sync-backlog-index.mjs` iterated a hard-coded
  `['infra','app','both']` lane order. A project with different lane names would have
  produced an index that **silently omitted its own issues** — no error, just missing rows.
  Anything that enumerates project vocabulary must derive it.
- **Templates belong in the org `.github` repo, not here.** GitHub distributes community
  health files from `entercloud-cz/.github`; a second copy here would be the copy GitHub
  never reads, which is the one that rots unnoticed.
- **Claude Code has no skill composition.** No `requires` field, and a skill instructing the
  model to invoke another skill is model-discretion, not a contract. **Do not build a "root"
  skill** that dispatches to the others: it adds a hop that can be skipped, the sub-skills
  stay independently invocable anyway, and a mandatory rule still needs a trigger line in the
  consumer's agent file.
- **A skill's reach is controlled by two supported mechanisms**, not by a dispatcher:
  `paths` globs in the frontmatter (surface it only for relevant files — `docs-flow` uses
  this) and `skillOverrides` in a consumer's `.claude/settings.json`
  (`"on"` · `"name-only"` · `"user-invocable-only"` · `"off"`).
- **The payload is the filesystem, not git.** `walk()` in the CLI lists what is on disk, so
  anything that appears under a payload directory ships to every consumer and is hash-checked
  there for ever — including files git ignores. A `__pycache__` produced by *running the
  verification steps* made it into the payload during v1.14.0 and was caught only by diffing
  `list` against the previous tag. Diff it every time; `.gitignore` will not save you.
- **Skills are discovered live** — Claude Code watches its skill directories. When one still
  does not appear (typically a `.claude/skills/` created during the session), `/reload-skills`
  registers it; a restart is the last resort. Worth saying to a consumer who reports "the
  skill isn't there".

## Decisions already taken

Recorded here rather than as separate records while they are few; when they stop fitting
on one screen, graduate them into `docs/decisions/` in the format `docs-flow`
carries (`references/decision-records.md`).

**Vendored copies, not a submodule or a personal clone.** A clone must work with zero setup:
Claude Code discovers skills from files on disk, and any mechanism needing a second command
(`git submodule update`, a per-developer clone) will one day not be run — silently, on
someone else's machine. Copies are also reviewable in a PR and pin a version per repo.
*Rejected:* submodule (detached HEAD, `--recursive`, forgotten updates), personal-level
install (no pin, invisible in the repo, each machine differs), npm registry package (needs a
registry for five markdown and JS files).
*Cost accepted:* copies can be edited locally, which is why `check` exists.

**A Claude Code plugin does not replace the vendored copies** (v1.16.0, #60). A plugin
marketplace is the native way to distribute skills, so it was measured against the
zero-setup requirement above — and fails it on documented behaviour: a committed
`enabledPlugins` installs nothing (every collaborator still runs `claude plugin install`);
cloud sessions do not register `extraKnownMarketplaces`; `skillOverrides`, which consumers
already use to mute skills, does not reach plugin skills; and every skill is renamed
`<plugin>:<skill>`, breaking each consumer's trigger lines and overrides. `scripts/` would
stay vendored regardless — a consumer's CI runs them from its own checkout.
*Correction (#72):* org-wide **managed settings** (claude.ai Team/Enterprise, set by an
Owner) do install a plugin on every member's machine and in cloud sessions, unremovably.
That closes the install gap for members only — not for anyone outside the organization (an
external contributor, an API key, CI) — and leaves the renamed skills, the unreachable
overrides and the loss of a per-repository version. Re-checked 2026-12-08; the decision holds.
*Revisit when* a committed plugin declaration installs itself, cloud sessions included, and
per-skill overrides reach plugin skills: the plugin would then be the copy that cannot drift.

**`webapp-testing` is no longer vendored** (v2.0.0, #63). It was an upstream
*demonstration* skill we could not fix (its defects, #37, were ours to report but never to
change — verbatim copy), it overlapped `browser-check`, which carries its own fixture server
and checker, and the consumers that used it at all had muted it to `name-only`. Anyone who
wants it installs it from `anthropics/skills` personally. *Cost accepted:* a consumer that
muted it loses it rather than keeping it quiet. 2.0.0 also left the deletion to each consumer
by hand, which is what the next decision fixed.

**`update` retires what upstream dropped** (v2.1.0, #68). It used to only list such files,
so that removing something stayed a deliberate act; dropping `webapp-testing` then left
every consumer a cleanup that does not happen, and a dead skill loading in every session.
It now deletes a dropped file only while its hash matches the manifest — provably ours and
unedited — and the deletion still shows in the diff reviewed before committing, which is
where the deliberate act now lives. An edited file is kept and reported. Mentions in the
project's own files are listed as `file:line`, never edited: the agent file and settings
are the project's, and a historical mention must stay — whoever runs the update (normally a
Claude session) acts on the list. *Rejected:* rewriting `skillOverrides` in the consumer's
settings (a project file, and re-serialising JSON reformats it); keeping report-only.

**Updates are deliberate, never automatic.** A skill governs how work is done, so a change
to it should be seen by the person it governs. *Rejected:* a scheduled bot opening update PRs
in every consumer — it would trade a stale skill for PR noise nobody reads.

**Templates live in the org `.github` repo.** See the gotcha above.

**Opt-in capabilities ship as a skill with reference skeletons, never as payload or
templates** (v1.13.0, `browser-check`). The skill carries the discipline plus a
`references/` directory the model instantiates into a consumer **only on invitation**;
the copies are the project's own from that moment, because their content (fixtures,
selectors) is project vocabulary.
*Rejected:* a payload unit (`scripts/`-style or a new top-level dir) — lands hash-checked
in every consumer, so it is not opt-in, and the consumer MUST edit fixtures, which makes
`check` fail forever (the exact anti-pattern under "The one rule"); a `templates/`
starter — `init` writes it into every new project, and a deleted starter resurrects on
the next `init` run; editing the vendored `webapp-testing` — foreign, verbatim, its
NOTICE forbids it.

**Two skills are the working agreement; the rest are help** (v1.14.0). The starter agent
file used to call eight skills mandatory, and the backlog workflow failed a pull request
because a generated block had not been regenerated. Both are the same mistake: a standard
that is enforced everywhere stops being read anywhere. Now `issue-flow` and `docs-flow` are
invoked as a matter of course, everything else is reached for when its subject is at hand,
and the only check that may fail a consumer's run is the drift check — which catches a
locally edited vendored file, i.e. a change that would silently never reach the other
repositories. (Since v2.4.0 `check` has one more way to fail, a malformed `prototypeFlow`
block — the tooling decision below says why that is the same kind of failure.) *Rejected:* keeping the reserve gate and marking it non-required per project
(the same trap one setting away); dropping the reserve report altogether (it is genuinely
useful, just not worth blocking on).
*Cost accepted:* a stale reserve block can now merge. It is deterministic and regenerating
it is one command, so the cost is a stale generated paragraph — not a wrong document.

**The lane vocabulary is named, and adopting a lane is a procedure** (v1.15.0, #53). The
standard described lanes only as an abstraction — "read the ownership map from the agent
file" — and named none, so every project re-derived the same three from scratch. Two
consumers reached compatible definitions of a product lane independently, one of them
through two decision records and the other having to describe its routing test as a
*departure* from `issue-flow`. A vocabulary nobody names is re-invented per repository,
which is the opposite of a standard. `issue-flow` now names `infra`/`app`/`product` with
what each owns and the tie-break when the file test cannot decide, and
`references/adopting-a-lane.md` carries what must happen when a project introduces one —
because the observed failure is not the wrong lane, it is a label that routes nothing.
*Rejected:* keeping lanes abstract (every consumer pays the derivation cost and the
definitions drift apart — what we had); a lane list in `.dev-standards.json` validated by
the CLI (invariant 5 wearing a different hat, and it would make lanes mandatory in shape
even where they are absent in content); a `lanes/` payload of per-lane documents (each would
have to enumerate the paths its lane owns *in a given project*, which is the project's to
state — so it would be a shared file every consumer edits, the exact anti-pattern above).
*Cost accepted:* a project whose split is genuinely something else now reads three names it
does not use. The skill says the subset is a choice, and where a skill and a project
disagree the project wins.

**Prototype-first is a skill a project opts into, and its steps are the second named
vocabulary** (v2.3.0, #74). One consumer built the model — a working prototype on invented
data before the implementation is planned — and it stayed that repository's habit: nothing
here named a prototype, so every other project would re-derive it, and a team with no web
page would conclude it was not meant for them. `prototype-flow` now states it: four steps,
each item carrying its step as one label; prototype code in the repository, apart from the
product, each prototype claimed by a manifest; and two modes, because an address behind a
sign-in is the wrong tool for anything that is not a hosted service — `hosted`, and `local`
with a *look-list* as the thing shown. `issue-flow` stays the entry and points to it — and
carries the one line the new skill cannot: where a project has stated a mode, an item is
filed with its step, or with why it needs no prototype. A fix never loads `prototype-flow`,
so only the skill that files every item can make a skip something said (the first eval run
showed it: with the rule in the new skill alone, no fix ever said it).
*Rejected:* a required flow (a repository that never draws a screen learns to ignore the
standard — so a project states `none` with a reason, once, and the skill is silent there;
a project that states nothing is worked as before, with at most one line saying so); an
approval at each step (the model's point is speed — a project that wants a gate writes it into its own
agent file, and the skill must not grow one); `issue-flow` dispatching to it (the root-skill
design above — the consumer's trigger line names both); hosted as the only mode; naming a
`prototypeFlow` config block in this release (`update` rewrites `.dev-standards.json` and
keeps only `issueFlow`, so a block written before the CLI knows it would be dropped by the
next update — it arrives with the tooling, #75; until then the project's values are a
*Prototype conventions* section of its agent file).
*Cost accepted:* until #75 the comfort — the address handed over unasked, a session that
knows which prototype its branch is — rests on the session's discipline, not on tooling;
and every consumer vendors a skill it may never use. The description is the only part that
loads until it is invoked, and `skillOverrides` mutes even that.
*Not yet the announced standard:* that waits for two pilots — the consumer that built the
model on the vendored tooling (#76), then one repository with no page in local mode (#77).
A standard proven only where it was invented is the habit it started as.

**The prototype flow's comfort is one generic command, and everything unasked calls it**
(v2.4.0, #75). v2.3.0 left "where is it?" to the session's discipline. Now a project's
values are a `prototypeFlow` block in `.dev-standards.json` and `scripts/prototype-links.mjs`
answers from it: `links` (which prototype this branch is, its addresses, item, pull
request), `status` (every prototype, its age and stale shadows) and `--hook <Event>` (the
same answers as the JSON a Claude Code hook prints). The script knows no step and no
label: `steps` is the project's ordered map, read by lookup (invariant 5). Four things
were decided with it:
- **`install`/`update` keep every top-level key they do not manage.** They used to rebuild
  the manifest from `issueFlow` alone, so any later block would have been dropped by the
  next update — the reason v2.3.0 could name no config key.
- **The hooks fragment, the hosted workflow and the two starters ship as references of the
  skill, not as `templates/`** — `references/{hooks.json, hosted-workflow.yml, cli.mjs,
  runtime.mjs}`, instantiated on adoption and the project's own from then on (the opt-in
  decision above). `init` writes every template into every new project, so a deploy
  workflow would land where the mode is `local`; and templates never reach the existing
  consumers, which are the ones adopting. `templates/` gets only what a project that
  adopts nothing can carry unchanged: an unfilled *Prototype conventions* section in the
  starter agent file, which reads as "not adopted" until its TODOs are replaced. The
  trigger line and the four step labels are **not** in the templates — the seeder never
  deletes a label, so a project that declined would clean its tracker by hand; adopting
  adds both (`references/adopting.md` carries the labels to paste).
- **`check` fails on a malformed block**, against "only drift may fail a run". It is the
  same kind of failure: offline, deterministic, and otherwise invisible — a malformed block
  silences every hook, and nobody notices a comfort that stopped arriving. An absent block
  is not a finding.
- **A hook never fails and never blocks a command**; on any doubt about the project's
  setup it prints nothing, and where only the deploy's result cannot be read (`gh` missing
  or signed out) it hands over the addresses and says the result is not known. The
  one deliberate exception is `Stop`, which continues a turn once when the turn touched
  prototype files and its closing message lacks the address — a `Stop` hook cannot add
  context any other way. A project leaves that entry out of its copy if it disagrees.
*Rejected:* the starter `cli` inside the `scripts/` unit, so every project runs the same
one (create and remove know the product's tree, its entry point and its fixtures — a
shared file every consumer edits; the generic part is exactly what went into the shared
script); a list of what "still describes the old habit" printed by `update` (no
deterministic signal for prose about a previous way of working — not built, said here);
a hook for a push made outside Claude (there is no such event — `UserPromptSubmit`
compares the branch's upstream with what it last saw instead).
*Cost accepted:* `test/` now exists and must be run (`node --test test/*.test.mjs`) — it
is outside `PAYLOAD` and must stay there; hook details follow the Claude Code hooks
reference as read in December 2026 and are re-checked when that changes; and none of it
can be seen working from inside this repository — the stub `gh` in the tests proves the
logic, the pilot (#76) proves the tooling.
*First finding of the pilot (v2.4.1, #76):* the consumer that built the model keeps
manifests in the shape the standard was generalised from — another name for the item, its
files spread over fields of its own, shadows keyed from its product directory — and about
fifteen files there read that shape. It adds `item` and `files` beside its own fields, and
states `prototypeFlow.shadowsUnder` for the keys. *Rejected:* making it rename its fields
(a rewrite of a runtime with a release train, to prove tooling); an alias for the item's
field name in the shared script (the field names are the standard — a path is a project's
to state, a name is not). The key passes the bar: any product whose overlay lies over one
directory would use it unchanged.

**A versioned document never mirrors live tracker state** (v1.5.0). `sync-backlog-index.mjs`
used to write open/closed-per-lane into the work document. That mirror can only be refreshed
*after* an item closes — i.e. after the change that closed it merged — so every finished
piece of work owed the consumer a second commit containing nothing but a generated file, and
until that commit the document was wrong. Now the document holds only what the repository
owns (the manifest-derived reserve: deterministic, offline, `--check`-able) and `--emit`
prints the live view to stdout for a CI summary or a terminal.
*Rejected:* a bot that commits the refreshed index (trades a stale document for bot commits
on the default branch, and races concurrent merges); a CI check that fails the PR until a
human commits it (that IS the second commit, only mandatory); keeping the mirror and
accepting staleness (a mirror exists to be trusted, or not at all).

## Working in this repo

- **Work is tracked as issues in this repo** (`gh issue list -R entercloud-cz/dev-standards`).
  The `issue-flow` discipline applies: file before working, close with evidence — what
  changed and how you know it works.
- The skills are **published** here, not vendored into here: that would put two copies of
  the same file in one repository, and `check` would compare a file against itself. When
  working here, follow their content directly.
- **Verification before a release** — all offline:
  ```bash
  node --check bin/dev-standards.mjs scripts/*.mjs scripts/lib/*.mjs
  node --test test/*.test.mjs                     # name the files: Node 25 rejects a directory
  node bin/dev-standards.mjs list                 # payload is what you expect
  (cd "$(mktemp -d)" && node <repo>/bin/dev-standards.mjs install)   # install into a scratch dir
  # EVERY workflow, here and in templates/ — a starter is as easy to break as a real one
  for f in .github/workflows/*.yml templates/.github/workflows/*.yml; do
    python3 -c "import yaml,sys;yaml.safe_load(open(sys.argv[1]))" "$f"; done
  # every SKILL.md frontmatter parses, name matches its directory, description is non-empty
  # — a malformed block does not error, the skill simply is not there
  # reference files ship to every consumer and nothing else checks them. Parse, never
  # py_compile: py_compile writes __pycache__ INTO the payload directory, and the next
  # `list` cheerfully vendors a .pyc to every consumer (this happened while writing v1.14.0).
  node --check skills/*/references/*.mjs
  python3 -c "import ast,sys;[ast.parse(open(f).read()) for f in sys.argv[1:]]" skills/*/references/*.py
  for f in skills/*/references/*.yml; do
    python3 -c "import yaml,sys;yaml.safe_load(open(sys.argv[1]))" "$f"; done
  for f in skills/*/references/*.json; do
    python3 -c "import json,sys;json.load(open(sys.argv[1]))" "$f"; done
  # last: the payload is exactly what you intended — diff it against the previous tag
  node bin/dev-standards.mjs list
  ```
  Then, in a real consumer: `update`, run its tooling, and `check` — a change that breaks a
  consumer's scripts cannot be seen from inside this repo.
- **A change to `issue-flow`, `docs-flow` or `prototype-flow` is not done until the evals say
  so** (#61). A shorter skill that dropped a rule fails nothing else — the session simply
  stops filing before working. Run the suite and compare with the baseline recorded in #61:
  ```bash
  claude plugin eval . --scaffold --trust-plugin --no-publish \
    --model claude-sonnet-5-5 --judge-model claude-sonnet-5-5 \
    --allow-tools Bash Write Edit -j 4 --max-cost-usd 25
  ```
  Every run is real model calls. `--no-publish` keeps the report local (the default
  publishes it to claude.ai); `--scaffold` runs our own `evals/*/setup.sh`. Each case starts
  in an empty sandbox holding a fixture consumer (`evals/_project/`) whose tracker is an
  offline script, so no case can reach a real one. Pin both models: a model rollout must
  not read as a skill regression. `.claude-plugin/plugin.json` exists only so the command
  can load `skills/` as a plugin — it is not a distribution channel (see the plugin
  decision) — and neither it nor `evals/` is in `PAYLOAD`.
- Commit messages end with the Claude co-author trailer. Commit and push only when asked.
- Reply to the user in Czech; code, comments, commits and docs stay in English.
