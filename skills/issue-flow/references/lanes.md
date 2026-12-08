# Lanes

What the org's lane names mean, how an item is routed to one, and what happens when an item
needs more than one. Which lanes a project actually has, who owns them and which files they
own is in its agent file; introducing one is `adopting-a-lane.md`.

## The vocabulary

A lane is a slice of the work with **one assignee**, so that "what am I working on" has one
answer. Review is a separate axis: a lane whose output is decisions may request review from
two people on purpose.

A project uses the subset it needs. One lane is a legitimate shape, and so is one lane per
repository — then the split is the repository boundary, and cross-lane work is a link
between two trackers rather than a label.

| Lane | Owns | An item is in it when |
|---|---|---|
| `infra` | the platform: infrastructure code, pipelines, schema and migrations, CI, deployment | its acceptance is about how the system is built, run or deployed |
| `app` | the application and the surfaces a user meets | its acceptance is about how the product is implemented |
| `product` | what the product **must** do — the normative specs, wherever the project keeps them | what it settles is a product decision, even when carrying it out touches another lane's files |

## Routing

**Route by the files the item will touch** — that is what decides who may edit them. Where
lanes own separate trees (`infra` against the rest, nearly always), that is the whole test.

**`product` is routed by content.** An item is product's when what it needs is a decision
about what the product must do. Where the project keeps a normative half of its product
explanation (`docs-flow`), the decision is written there — which is why the lane owns those
files — and the item stays product's even though carrying it out touches code. Where the
project keeps none, the lane owns no files and the agent file names which document states
each lane's acceptance. "The work happens in application code" never makes it an `app`
item. Needing another lane's file here means naming who makes that *edit*, not relabelling
the item.

A project's routing rule that departs from the file test says so deliberately — read it as
decided, not as a mistake to correct.

## Items that span lanes

An item that genuinely spans lanes says which half lands first and is assigned to whoever
does that half. A product decision that will later need code is **not** automatically one:
whether the build rides along or becomes the next item in the lane that owns the code is
the project's call — say which, and leave the item where it is.

**Past two lanes, prefer "blocked on" over "cross-lane".** A label meaning "both" stops
naming which two the moment there is a third. Most items that feel cross-lane are one
lane's work waiting on another: give them to the lane whose work the item **is**, with a
marker naming the lane they wait for. Where the awaited work is a decision, that lane is
the one deciding. Keep the cross-lane label for work that happens in two places at once.

**Hand over instead of closing.** When your half lands: move the waiting-on marker to the
other lane, **reassign** the item, and comment what exists now and what remains. Only
whoever does the last half closes it. An item whose marker and assignee still point at the
finished lane is invisible to the person who could complete it.

## CODEOWNERS

A code owner without **write access** is not a code owner: GitHub does not request review
from them and does not warn — the file validates and the request quietly goes elsewhere.
After adding an owner, open a change touching their paths and confirm they were asked.
