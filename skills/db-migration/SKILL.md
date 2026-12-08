---
name: db-migration
description: Changes a database schema that already holds data safely — guarded, re-runnable migrations, expand/contract sequencing, backfills and isolation seams. Use when changing tables, columns, indexes or constraints, writing or running a migration or backfill, or shipping an upgrade to a database the org does not operate.
paths:
  - "**/*.sql"
  - "**/migrations/**"
  - "**/db/migrate/**"
  - "**/Migrations/**"
---

# Database migration

A schema change is the one change a redeploy cannot undo: once data exists in the new shape,
"roll back" means another migration, written under pressure. So a migration must survive a
crash halfway and a re-run, the application must keep working while the schema is
mid-change, and no isolation boundary may quietly stop existing.

Where migrations live, how they run and the dialect are the project's — read them from its
agent file and how-to document. With no migration mechanism, say so and propose one suited
to the runtime rather than inventing files.

**Bootstrap is not migration.** Applying the full schema to an *empty* database is the
deployment's job (`azure-deploy`, operated mode); this skill governs the database that
already exists.

## Who runs it — declare the mode per deployable

- **Operated** — the database is the org's and the org runs the mechanism. Everything below
  applies.
- **Shipped** — the application leaves as a versioned artifact and the database is the
  customer's; nobody from the org is there at upgrade time. Everything below applies, plus
  the upgrade contract in `references/shipped-mode.md` (mandatory ledger, version handshake,
  explicit migrate step, compatibility floor, tested upgrade matrix).

## One migration per change

- **Traceable to exactly one tracked item** (an item may own an ordered expand and contract),
  named so order is unambiguous: a timestamp or sequence prefix plus the item's slug.
- **A migration that ran anywhere is never edited or renumbered** — staging, CI or a
  teammate's copy will never re-run it. A wrong migration is corrected by the next one.
- Append only. When two changes race on a number, the one that has not run anywhere takes
  the new number; timestamp prefixes do not collide.

**Two ways a change silently reaches nobody**, both because a fresh database is usually
built from a schema file and stamped current without running the migrations:

- **Reference data a migration inserts also goes into the schema file, in the same change**
  — otherwise a new environment comes up with an empty catalogue and no error. Backfills of
  existing rows belong only in the migration.
- **Editing a re-applied file (policies, seeds, views, the schema file) needs a migration
  in the same change**, even a trivial one — otherwise no ledger row moves and the runner
  correctly concludes there is nothing to do.

When the ledger cannot answer, **refuse — never default**: unknown is not "nothing to do".
An empty ledger on an existing database reads as version zero, so a bootstrap seeds it.

## Guarded and re-runnable

The runner can crash after statement three of five and will be run again, so **re-running
the mechanism must be a no-op**:

- **With a ledger**, recorded migrations never re-run — respect it and never apply one by
  hand around it. It does not cover a crash *inside* a migration: where DDL is not
  transactional, each migration must itself be re-runnable.
- **Without a ledger** (operated mode only), guard every statement: create-if-absent,
  add-column-if-missing, a catalog probe before anything the dialect cannot guard inline.
- Use a transaction where the platform honours one for DDL; otherwise order statements so an
  interruption leaves a state the guards can see — never a half-renamed pair.
- **Test the no-op**: run the mechanism twice against a copy of real data; the second run
  changes nothing.

## Changes the running application must survive

Code and schema never change atomically. Pick which window is safe — **expand, migrate,
contract**:

1. **Expand** — add the new shape beside the old (a nullable column, a new table, a view
   serving both). Old code keeps working.
2. **Migrate the code** — write the new shape, tolerate the old. If both are written for a
   while, say so in the item.
3. **Contract** — drop the old shape in its **own, later** migration, once there is evidence
   nothing reads it (a query log, a count, a code search — name it).

A rename or type change is expand + contract in disguise; done in place it breaks whichever
side of the deploy window you did not pick.

## Backfills are their own step

- **Batched and resumable**, keyed on what is already converted, and throttled so the live
  application is not starved.
- **Verified by count** before any contract: expected, converted, failed (and why).

## Isolation seams survive every migration

Where the schema carries a boundary — a tenancy column, row-level security, role grants:

- **A new table without the seam is a leak**, not an omission.
- Keep the seam's definition idempotent and re-applicable, re-apply it after schema changes,
  and **verify from the least-privileged role** — a passing probe is worth more than the DDL.

## Evidence when the item closes (`issue-flow`)

1. The mechanism ran **twice** against a copy of real data or a non-production environment;
   the second run changed nothing.
2. The unsafe side of the deploy window is named, and the chosen order is safe for it.
3. Backfill counts are recorded: expected, converted, failed.
4. Isolation probes pass from the least-privileged role — or "no seam", said explicitly.
5. Shipped mode: the checks in `references/shipped-mode.md` passed.
6. The how-to document carries the exact run command.
