# The manifest

One per prototype: a small JSON file, named after the prototype, in the prototype
directory. It is what makes a prototype something that can be listed, dated and removed,
rather than some files that arrived with a branch. Everything that lists prototypes, shows
their age or deletes one reads the manifests and nothing else.

**Every `*.json` directly in the manifests directory is read as a manifest.** Keep other
JSON out of it — fixtures in a subdirectory are fine — or point `manifests` at a directory
of its own; a stray file shows as `unreadable` in `status`.

## The fields

| Field | Required | Holds | It is there so that |
|---|---|---|---|
| `slug` | yes | the prototype's name: short, lower-case letters, digits and dashes | one name serves as the manifest's file name, in hosted mode part of the address, and the prototype's branch where such branches have a form of their own |
| `title` | yes | what a person calls it | a list of prototypes can be read |
| `item` | yes | the tracker item | the plan, the step and the acceptance are one hop away |
| `owner` | yes | the item's owner | it is known whose prototype it is, and who to tell about a stale shadow |
| `created` | yes | the date it was made | its age can be shown — an unbuilt prototype ages in view |
| `files` | yes | its own new files — fixtures and a look-list kept in the repository included — as paths from the repository root, every one under the prototype directory | they are claimed (rule 1) |
| `shadows` | yes | an object: for each product file it shadows, that file's path and the content id of the version it was copied from; `{}` when it shadows nothing | staleness can be seen and repaired (rule 2) |
| `spec` | no — `null` when there is none | the document it prototypes | what it taught has somewhere to go back to |
| `answers` | no | the endpoints or commands its fixtures answer, including any the product already answers | the contract it sets is listed for the implementation plan, and two prototypes naming the same one fail the project's check instead of racing |

The field names are the same in every repository so that prototypes list the same way
everywhere. A project may add fields of its own; it does not give these another meaning.

A shadow's key is the product file's path from the repository root. A project whose
overlay lies over one product directory, and whose manifests name a shadowed file from
there (`list.html` for `web/list.html`), says so once — `prototypeFlow.shadowsUnder` —
and keeps its keys; the tooling reports such a file by its path from the root all the same.

A prototype's branch is named as the project's conventions say. Where they give such
branches a form of their own — a prefix followed by the slug, which hosted mode needs in
order to know which push deploys — the slug names the branch too. Otherwise the branch is
named from the item, as `issue-flow` has it, and the tooling finds the prototype by the
item number that leads the branch's name or one of its path segments. It says only that
the branch is named for the item: whether the branch builds the prototype or implements
the item is read from the item's step.

One field of the project's own is worth knowing: the starter `cli.mjs` reads **`examples`**
to write the look-list — a list in the plan's order, each entry either
`{ "says": "<the plan's sentence>", "run": "<command line>" }` or
`{ "says": "…", "notShown": "<reason>" }`. The plan lives in the tracker, which that command
cannot read offline, so the plan's examples are copied here. Its `look` runs each `run`
through the shell from the repository root; for pages, `run` is the project's screenshot
command or a request that shows the answer, and `$PROTOTYPE_URL` is provided — the local
runtime is started for the run. The field belongs to the project's copy of that command,
not to the standard: nothing shared reads it.

An invented example:

```json
{
  "slug": "bulk-export",
  "title": "Bulk export",
  "item": 123,
  "spec": "docs/specs/0007-bulk-export.md",
  "owner": "a-developer",
  "created": "2026-01-15",
  "files": ["prototype/commands/export.mjs", "prototype/fixtures/export-jobs.json"],
  "shadows": {
    "src/commands/list.mjs": "3b18e512dba79e4c8300dd08aeb37f8e728b8dad"
  },
  "answers": ["export", "list --exported"]
}
```

Here `prototype/` is the overlay and `src/` the product, so the shadow itself is
`prototype/commands/list.mjs` — claimed by its entry in `shadows`, not listed again in
`files`. The project's create command writes the manifest — the slug checked (free, and
not a name the runtime or the master prototype uses), the item and owner filled in, each
shadow copied and its base recorded — so that nobody types a content id by hand.

## The three rules it enforces

**1. Every prototype file is claimed.** Every file in the overlay is named by a manifest,
and every manifest names only files that exist. An unclaimed file is work nobody can
attribute and no command will ever remove; a claim to a missing file is a manifest that
has started lying. The runtime's own files are not prototype files and are not claimed.
Unlike a stale shadow (below), both failures are made by the prototype's own change, so a
check that refuses them fails the right person.

**2. A shadow records what it was copied from.** The content id of the product's file at
the moment of copying — the version control system's own id for those bytes, which can be
recomputed from the file wherever the check runs. Without it a shadow is a fork with no
ancestor: nobody can say whether the product moved underneath it, and bringing it up to
date is a rewrite. With it, staleness is one comparison, and catching up is a three-way
merge of the base, the shadow and the product's file as it is now — after which the new
base is recorded in **every** manifest that claims that shadow, or the others go on
reporting a staleness that has been repaired. The starter stores the copied bytes under
their id as well (`git hash-object -w`), so a base taken from a product file that was never
committed can still be read back for the merge.

**When that merge conflicts, the new base is recorded all the same.** Withholding it would
make every re-run merge from the old base again and conflict with the person's own
resolution. The markers left in the shadow are what the project's check reports until
they are resolved.

**3. `remove` deletes exactly what is claimed.** The project's remove command takes out
the files one manifest names and its shadows — the copies in the overlay — then the
manifest. And:

- nothing outside the prototype directory, whatever a manifest says — least of all the
  product file a shadow was copied from;
- nothing at all on the word of a manifest that fails rule 1 — it names paths nobody has
  checked. The starter goes further: its `remove` refuses while the prototype directory
  holds an unclaimed file or a symbolic link, whichever prototype it belongs to — a
  failure of the project's check that names no prototype stops every removal;
- not a shadow that another prototype claims too — it is theirs as much.

That is what the implementing change runs, and why "delete the prototype" is one command
and not a search. It is also how an abandoned prototype goes: removed, with the reason on
its item. A prototype is built or removed; its age in view is what keeps it from being
neither.

## A stale shadow is shown, not failed

When the product's file has moved since a shadow was copied, the prototype is showing an
old version of everything around its change. That is **shown** — in the listing of
prototypes (`node scripts/prototype-links.mjs status` flags it `stale`, or `gone` when the
product's file no longer exists), as a warning of the project's check, which names the
command that merges it, and by the session when it starts work on that prototype.

It is never a failing check on the change that moved the product's file. That change
belongs to someone else, who cannot repair a prototype they do not own, and a check that
goes red whenever anyone touches a shadowed file blocks every prototype at once. The
prototype's owner brings the shadow up to date before the next showing. A shadow whose
product file is gone altogether has nothing to follow: decide by hand, on the item.

## Two prototypes changing the same file

There is one overlay, so a second prototype that shadows a file already shadowed gets the
**same** shadow file, claims it too, and records the same base. Both edit one file; their
branches meet as an ordinary merge conflict in it, resolved by whoever merges second.
That conflict is what "accumulating into the master prototype" means in practice: the
place where two accepted ideas about one page or command are made to agree, before either
is built.

A shadow left with conflict markers is still served as it is, so the project's check
reports it — the starter's `check` warns until they are gone — rather than letting it be
discovered in front of the owner. The shared `status` listing compares content ids only
and does not see markers.
