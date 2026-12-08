# Shipped mode — the upgrade contract

For an application that leaves as a versioned artifact (a container on a registry) to run
against a database the customer operates. Nobody from the org is present at upgrade time: no
one to hand-run SQL, no copy of the customer's data, no channel to repair a half-applied
upgrade. Everything in the skill applies, plus this.

- **The artifact carries its migrations, its mechanism and a mandatory ledger.** The ledger
  records what ran **and the compatibility floor** — the oldest release still able to run on
  this schema, raised only by compatibility-breaking migrations (contracts). On an empty
  database the same mechanism bootstraps every migration from zero, through the same ledger;
  there is no pipeline-owned bootstrap.
- **Startup begins with a version handshake.** Schema older than the artifact needs: refuse
  to serve and name the missing step (on first install, the bootstrap). Artifact older than
  the schema's floor: refuse as loudly — it was rolled back past the supported window.
  Ledger entries newer than the artifact but at or above the floor are the supported
  rollback window: serve. A precise refusal is a support ticket; a guess is data corruption.
- **Migration is an explicit step, never an unconditional boot side effect.** Ship a
  dedicated way to run it (a subcommand, an entry point, an operator-run job); auto-apply at
  startup only behind an opt-in the operator sets. The step prints its plan first and can
  stop there, and enforces the upgrade matrix — running it before first boot must not bypass
  the handshake.
- **The operator's backup is the only rollback of data.** No down migrations: the artifact
  rolls back down to the floor; the schema rolls back by restore. The migrate step says so,
  and verifies — or at least warns about — a backup before touching anything.
- **Backward compatible, forward gated.** New code refuses to serve until the migrate step
  ran; every schema change tolerates the code of every release at or above the floor. So a
  contract ships **no sooner than one release after the last release whose code touches the
  old shape**, raises the floor, and probes that the expand it completes actually ran here.
- **Customers skip versions — test the jumps, and enforce them.** State the supported
  upgrade matrix (strictly sequential, or any-to-latest) and test every supported starting
  version against the current migrations, on **a representative dataset the project keeps
  at realistic scale** — the closest thing to customer data the org will have.
- **Release notes state the migration's cost**: whether this release migrates, expected
  duration and locking, and the backup it expects. A surprise table rewrite in the middle of
  a customer's upgrade is how trust ends.

## Evidence (in CI, at the latest by the release that ships the migration)

- The handshake refused a too-old schema and an artifact below the floor.
- A **previous-release artifact served correctly against the migrated schema**.
- The upgrade matrix ran: every supported starting version reached the current schema on the
  representative dataset.
