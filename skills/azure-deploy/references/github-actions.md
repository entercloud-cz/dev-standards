# GitHub Actions — deployment workflows and required checks

## Deployment workflows

- **Manual dispatch only.** A person applies a deployment; no push or schedule trigger. The
  infrastructure workflow takes a mode: **`what-if`** (preview, writes nothing — secrets
  included) and **`deploy`**. Run what-if before the first deploy of any change.
  *The one exception is a prototype environment's workflow* (`prototype-flow`,
  `references/hosted.md`): it deploys on a push of the prototype's branch and takes no
  dispatch, because that environment holds no data and no secret and a rollback there is a
  push of the earlier commit. It is neither a deployment of the product nor a gate, so the
  rule about gates below does not reach it either.
- **One concurrency group per environment, shared by both workflows**, without cancellation
  — an infrastructure deploy must not race an application roll on the same stamp.
- **A parent never waits in its own child's concurrency group.** A called workflow asking
  for the group its caller holds queues behind the run waiting for it: a deploy that never
  finishes and never errors. Lock per environment when dispatched directly, per run when
  called.
- **GitHub Environments are the gate.** The job's `environment:` is the input environment;
  production carries required reviewers; per-environment values live in the Environment's
  variables and secrets.
- **OIDC federated credentials by default** — `id-token: write`, no long-lived secret. A
  service-principal secret is the fallback for constraints that rule OIDC out, recorded as
  debt with an item; an identity that has no secret never gets one back. A new environment's
  federated **subject is read from the run, never constructed** (its format has changed, and
  the API can report the old form while the platform issues the new): dispatch in preview
  mode, let the login fail, copy the subject it printed. One credential per environment — a
  wildcard subject hands a privileged identity to every environment at once.
- **Pin live values before redeploying** — image, generated name, endpoint. A live value
  outranks a configured variable, which outranks a derived default.
- **Read `what-if` literally.** It normalises some values, so a stamp exactly in sync can
  report a modification for ever, and it does not evaluate nested deployments, so a layered
  template shows much as "ignore". Record the permanent noise in the workflow header, and
  never decide anything on "the diff was empty".
- **The workflow header documents its own configuration** — every required and optional
  variable and secret, what it gates, where it is set. It is the one authoritative list; the
  how-to document points at it. A preflight checks presence (never values) and fails with
  the exact settings path to fix.
- **Log the effective state**: echo resolved non-secret parameters before deploying, mask
  secrets as soon as they are assembled, write deployment outputs to the step summary.
- **Read the live state before dispatching.** Two people deploy the same environments; your
  checkout does not know what is on one.
- **An escape hatch is recorded, not absent.** A rule with no way around it gets bypassed by
  hand. Give the bypass a named input that prints who used it and why into the summary.

## Required checks — require few, and keep them reachable

- **Only a check that reports on every pull request may be required.** A job skipped by
  `if:` reports success and satisfies the requirement; a workflow skipped by a `paths:` or
  branch filter reports nothing, and the pull request waits for ever ("Waiting for status
  to be reported"). Skip at job level; never path-filter a required workflow.
- **A matrix job is a poor required check.** Its contexts are named per cell, and a skipped
  matrix never expands, so those names never appear. Require a small non-matrix job after
  the matrix instead.
- **Narrowing triggers can make a required check unreachable.** Check what the ruleset
  requires before reducing the events a workflow listens to.
- **Every gate also takes `workflow_dispatch`.** A check only a webhook can start is
  unreachable exactly when webhooks are throttled — which is when people merge anyway.
