# The manifest

One per prototype: a small JSON file, named after the prototype, in the prototype
directory. It is what makes a prototype something that can be listed, dated and removed,
rather than some files that arrived with a branch. Everything that lists prototypes, shows
their age or deletes one reads the manifests and nothing else.

## The fields

| Field | Required | Holds | It is there so that |
|---|---|---|---|
| `slug` | yes | the prototype's name: short, lower-case letters, digits and dashes | one name serves as the manifest's file name and, in hosted mode, part of the address |
| `title` | yes | what a person calls it | a list of prototypes can be read |
| `item` | yes | the tracker item | the plan, the step and the acceptance are one hop away |
| `owner` | yes | the item's owner | it is known whose prototype it is, and who to tell about a stale shadow |
| `created` | yes | the date it was made | its age can be shown — an unbuilt prototype ages in view |
| `files` | yes | its own new files — fixtures and a kept look-list included — as paths from the repository root | they are claimed (rule 1) |
| `shadows` | yes | an object: for each product file it shadows, that file's path and the content id of the version it was copied from; `{}` when it shadows nothing | staleness can be seen and repaired (rule 2) |
| `spec` | no — `null` when there is none | the document it prototypes | what it taught has somewhere to go back to |
| `answers` | no | the endpoints or commands its fixtures answer, including any the product already answers | the contract it sets is listed for the implementation plan, and two prototypes answering the same one are refused instead of racing |

The field names are the same in every repository so that prototypes list the same way
everywhere. A project may add fields of its own; it does not give these another meaning.

The slug does not name the branch. A prototype's branch is named as the project's
conventions say — from the item, as `issue-flow` has it, unless the conventions give
prototype branches a form of their own, which hosted mode needs in order to know which
push deploys.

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
reporting a staleness that has been repaired.

**3. `remove` deletes exactly what is claimed.** The project's remove command takes out
the files one manifest names and its shadows — the copies in the overlay — then the
manifest. And:

- nothing outside the prototype directory, whatever a manifest says — least of all the
  product file a shadow was copied from;
- nothing at all on the word of a manifest that fails rule 1 — it names paths nobody has
  checked;
- not a shadow that another prototype claims too — it is theirs as much.

That is what the implementing change runs, and why "delete the prototype" is one command
and not a search. It is also how an abandoned prototype goes: removed, with the reason on
its item. A prototype is built or removed; its age in view is what keeps it from being
neither.

## A stale shadow is shown, not failed

When the product's file has moved since a shadow was copied, the prototype is showing an
old version of everything around its change. That is **shown** — in the project's listing
of prototypes, on the prototype itself where it marks that it is one, and by the session
when it starts work on that prototype — with the command that merges it.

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

A shadow left with conflict markers is still served as it is, so the listing says so
rather than letting it be discovered in front of the owner.
