---
name: app-design
description: Guides the design of a new web application — or a redesign that changes its shape — before code is written, as the project's first documents, decision records and seeded backlog rather than a design document. Use when starting a new application or major module, when a product exists only as an idea or prototype, or when asked for a high-level, functional or UI design.
---

# App design

A design that lives in someone's head, a deck or a chat thread cannot be reviewed, argued
with precisely, or survive its author's absence. So the output of designing an application
is not "a design document": it is the project's **initial document set, its first decision
records and a seeded backlog** — the artifacts `docs-flow` and `issue-flow` keep true once
the build starts. This skill adds the **order** to create them in, and what each must
contain to still be worth reading mid-build.

Roles, not filenames: the project maps them in its agent file, and creating that map is part
of the design (step 3). Nothing here names a stack — the stack is one of the decisions.

## The order of artifacts

Each artifact feeds the next; written out of order, the documents restate each other. In an
existing repository the design work is itself a request, filed per `issue-flow` first.

1. **Concept — one page.** Who it is for, the core loop in one diagram and one sentence, and
   what success measurably is. Name the **source of truth** for the central data. No
   technology yet — a concept that names a database has skipped ahead.
2. **Decision records — before structure.** Every fork gets a record (format: `docs-flow`'s
   `references/decision-records.md`) before the documents that assume its outcome. Typical
   forks: tenancy and isolation · what owns the central data and what merely caches it ·
   frontend approach (a framework, or deliberately none) · runtime shape · how data gets in ·
   the background-work backbone · build or buy identity. Forks that arrive later in every
   project: the deployable unit and what mints a version · which environments exist and what
   evidence gates the last one · who owns a resource each pipeline touches only partly ·
   which way each guard fails (closed for data and authorization, open for advisory
   tooling) · the deliberate accepted risk. Not deciding is a decision too — record it with
   its trigger.
3. **The document set** — the `docs-flow` roles instantiated, and the agent file carrying the
   role→file map. Skeletons for the two explanations: `references/document-skeletons.md`.
   The set is closed: a "design document" beside it would hold nothing of its own.
4. **Functional design, surface by surface** (below) — this fills the product explanation.
5. **Graphic design** — `design-brief` to elicit the brief and let the user choose a direction
   from rendered variants, then the `frontend-design` craft inside it. Where they are
   unavailable, ask and record the choices. Put shared chrome under the consistency contract
   (below) before the third surface exists.
6. **Seed the backlog** (`issue-flow`): real items with acceptance criteria for the first
   increment, everything low-priority into the reserve, open questions kept as questions.
   Design ends with work filed, not with a document handed over.

## Functional design of a surface

A surface (page, screen, view) is designed when four things are written, each a sentence to
a short list:

- **Purpose** — what a user comes here to do.
- **Component inventory** — concrete enough to count: "a summary strip, a searchable table, a
  detail pane", not "a dashboard".
- **Backend contract** — the operations it calls and what they return; without one it is a
  mockup, not a design.
- **States** — empty, loading, error, permission-denied, designed rather than left to chance;
  an error belongs to the panel that failed, not the whole page.

Where the project has adopted `prototype-flow`, a new module or surface is designed
**through** a prototype, not ahead of one: the documents record what the prototype taught —
the contract its fixtures set, the states it exposed. The design is drafted with the plan and
corrected by the prototype.

## Open questions are not tasks

Keep them in the product explanation under one rule: what is clearly a defect or a decision
becomes an item or a decision record; a genuine question of intent stays a question until
its owner answers. Mark which is which, and resolve a question with the date and evidence
rather than deleting it — the record that something was once unclear stops it being re-asked.

## Keeping shared UI consistent — the contract triangle

Once a few surfaces share chrome (navigation, header, theme), the design system needs teeth
or the pages drift one harmless edit at a time:

1. **A decision record** for the frontend approach, naming the duplication cost and a
   measurable revisit trigger.
2. **A contract comment in the module that owns the shared chrome** — the integration points
   every page provides, the single source of shared styling, the short list of prohibitions,
   and the deliberate exceptions with their reasons.
3. **A conformance test** that fails on drift, naming in its header the divergence it
   prevents and what it deliberately does not enforce.

## Definition of done for a design

1. Every fork has a decision record with alternatives, costs and a revisit trigger.
2. The document set exists, each document knows its role, and no fact is stated twice.
3. Every surface has purpose, component inventory, backend contract and states.
4. Open questions are separated from tasks and marked as defect-suspect or intent.
5. The first increment is filed with acceptance criteria; the rest is countable in the
   reserve.
6. The agent file carries the role→file map and the trigger lines for the skills that govern
   the build.
