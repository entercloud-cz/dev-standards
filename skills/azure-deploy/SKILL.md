---
name: azure-deploy
description: Designs and operates an application's Azure deployment — layered Bicep, separate infrastructure and application workflows in GitHub Actions, secret flows, and the discipline that keeps a deploy trustworthy. Use when setting up deployment, changing infrastructure code, adding an Azure resource, writing or editing a deployment workflow, or handling deployment secrets.
paths:
  - "**/*.bicep"
  - "**/*.bicepparam"
  - ".github/workflows/**"
---

# Azure deployment

A deployment is trustworthy when a **new** stamp comes up in one pass, re-running changes
nothing it should not, and the infrastructure and application pipelines cannot undo each
other's work. Each rule below exists because breaking it produced the opposite: a deploy
that only works the second time, a running application reset to the template's placeholder,
a secret silently regenerated so the app and the vault disagree.

Workload name, modules, sizing, secret names, schedules and environments are the project's —
read them from its infrastructure code, parameters and agent file. Where operations are
written up is `docs-flow`'s how-to role.

**Writing or editing a workflow?** Read `references/github-actions.md` first — OIDC
subjects, what-if, concurrency, required checks.

**Hosting prototypes** (`prototype-flow` in hosted mode)? Read
`references/prototype-environment.md` — per-branch apps behind built-in authentication.

## The stamp

A **stamp** is one environment in one region, deployed from one entry-point template with one
parameters file. A new environment or region is the same template with different parameters
— never a copied-and-edited variant. What cannot be expressed that way is a design change
and starts as a decision record.

## Layering the infrastructure code

1. **Foundation pre-pass** (subscription scope) — only what later tiers need to receive
   secrets and roles: the resource group, a runtime identity and a vault where the stamp has
   them, their role assignments. A stamp with no such dependency skips it.
2. **Entry point** (subscription scope) — resource groups, the full parameter surface,
   delegation to wiring. Its header says what a stamp is and how to add one.
3. **Wiring** (resource-group scope) — the derived-names map, modules in dependency order (a
   shared runtime identity first: everything grants roles to it), shared environment and
   secret blocks, with banners stating the ordering reason.
4. **Modules** — **one resource concern per file**.

- **One pass, always.** The entry point re-declares the foundation's resources with the same
  names and **complete** properties — an incomplete re-declaration resets what it omits, a
  drifted name creates a second vault. A design where permissions or secrets land only on a
  second run is rejected.
- **Placeholder images.** Compute references a public placeholder, so infrastructure deploys
  before any application image exists; the pipeline pins real images.
- **Naming** comes from one map in the wiring tier: CAF type prefix, `<workload>-<environment>`
  core, a `uniqueString` token where global uniqueness is required, `take()` for length
  limits. Tags are one default set (`workload`, `environment`, `managedBy`, cost) unioned
  with caller tags, duplicated into the foundation so they do not churn between passes.
- **Optional capabilities** (front door, cache, alerting) sit behind boolean parameters, off
  where they cost money, with the enabling trigger in the parameter description.
- **Incremental deployment never deletes.** Removing a resource from the template leaves it
  running; renaming one runs both. Prune retired resources deliberately, idempotently, and
  **refuse on an unreadable read** — "I could not tell" is not "already gone".

## Two pipelines, two owners

- **Infrastructure owns declarative state** — resources, configuration, secret references —
  and never changes an application image: before deploying it reads the **live** image off
  each compute resource and pins it (live value → explicitly pinned variable → placeholder).
- **Application owns images and rollout** — build, push, update compute, roll the workers
  that share the image — and never runs the infrastructure deployment.

The same pattern covers any field the other pipeline mutates, and any value the platform
generated on first deploy (an endpoint name whose replacement would strand DNS): read it
live and re-assert it, or whoever deployed last wins.

## Secrets — two opposite flows, both fail-closed

Decide per secret which side is authoritative:

- **Self-managed** (session keys, internal API keys): **the vault is the source of truth.**
  Generate only on an explicit *not-found*; a read error fails the run — "the read failed"
  is not "absent". Retry reads while role assignments propagate. In what-if, use throwaway
  values and write nothing.
- **Externally issued** (an identity provider's client secret, a third-party key): **the
  issuer's copy is the truth**, kept as a GitHub Secret and synced *into* the vault before
  the deployment that references it. Fail fast when referenced but absent everywhere.

Never rotate a secret that encrypts data at rest like a session key — losing it loses the
data. Mark such secrets in the vault and in the how-to document.

## What IaC cannot do — post-deploy, in the same run

Data-plane steps follow the deployment as idempotent, guarded steps in the same workflow:

- **Database principals and schema**: grant the runtime identity with idempotent statements.
  Apply the full schema only when a probe object is absent; an existing database gets
  nothing implicit (`db-migration`). Validate interpolated identifiers; retry around a
  serverless tier resuming or roles propagating.
- **Temporary network openings** (a runner firewall rule) are removed by a cleanup that runs
  on failure too (`trap … EXIT`).
- **DNS converges, it is not asserted**: re-target only records pointing at the previous
  generation of the same infrastructure; warn and stop on records a human manages. Read
  validation tokens live — a captured output goes stale when it rotates.

## Application rollout

- **Version what you deploy**: tag the artifact with the git SHA, and stamp commit and build
  time into a health endpoint, so the running system answers "what is deployed".
- **Roll every workload running the same artifact** in the same run — or workers run
  yesterday's code against today's schema.
- Prefer building images **in the registry** over the runner: no engine, no registry
  credentials on the runner, one network crossing.
- **Capture and re-assert around lossy tooling**: where a CLI or API round-trip drops a field
  (verify against the current API version first), read the full object before the update,
  re-assert the dropped part after, and name the defect and version in a comment.

## Definition of done for a deployment change

1. `what-if` ran against a real stamp and its diff matches the intent — nothing unexpected
   replaced or deleted.
2. A new stamp still comes up in **one pass**, or the change says why provisioning order is
   untouched.
3. Neither pipeline can undo the other's work: live values still pinned, ownership intact.
4. Secrets follow their declared flow; nothing regenerates on a read error.
5. Post-deploy steps are idempotent — the workflow re-runs without side effects.
6. The how-to document has any new maintainer step; the workflow header stays the one list
   of its variables and secrets.
