# Adopting the flow

A project has **adopted** the flow when its agent file states a prototype mode of `hosted`
or `local` — that one statement is all this skill reads. `none` with a reason is the
explicit way out, and the skill is then silent. Stating nothing leaves it open: the project
is worked as before, and a session may say so once.

Adopting is the project's decision. Lay these steps out when asked how; never start them
unasked. Each one changes only the project's own files.

## 1. Write the *Prototype conventions* section of the agent file

One short section beside the issue conventions. It states:

- **the mode** — `hosted` or `local`; the skill's table of the two says which fits;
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

A command the section names has to exist. The first prototype usually writes them —
`local.md` describes the runtime they start, `manifest.md` what create and remove must
keep true — and they are the project's own code from the first line.

## 2. Add the trigger line

A skill is offered at the model's discretion; a rule that must apply needs its line in the
agent file, beside `issue-flow`'s — for example: "`prototype-flow` — when a request
would change what a user sees or does; say which step the item is at, or in one line why
no prototype is needed." A project that states `none` carries no such line.

## 3. Create the four step labels

One per step, named as the project names its labels (for example `stage/plan`,
`stage/prototype`, `stage/implementation-plan`, `stage/implementation`), created the way
its other labels are (`issue-flow`). Four, and no fifth for an approval or a review. Items
already open get the label of the step they are really at, or none.

## 4. Hosted mode only: the environment first

Create the hosting environment from `hosted.md` — and its platform reference, where there
is one — **before** the agent file says `hosted`. A mode stated ahead of its environment
sends people to an address that is not there. Until it exists the project states `local`:
hosted mode keeps the local loop, so nothing built meanwhile is wasted.

## 5. Write the lifecycle after the first run, not before

The project's own description of how a change travels here — in its README or its how-to
document (`docs-flow`) — is written **after** one change has gone through all four steps,
from what that run showed: the commands as they were actually typed, how long a deploy
took, what was awkward. Written beforehand from this skill, it describes a process nobody
has yet followed, and is wrong in the places that matter.

## Leaving

State `none` with the reason in the same section and remove the trigger line. Prototypes
still in the repository are built or removed first — a mode of `none` with a master
prototype behind it is a list nobody is told to look at.
