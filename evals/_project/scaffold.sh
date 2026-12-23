# Shared fixture for every eval case: a small consumer project, "report-service", that runs
# the org's working agreement — an agent file, a documentation map, and an OFFLINE tracker
# (scripts/tracker.mjs), so no case can ever reach a real one. Sourced by each case's
# setup.sh, which `claude plugin eval --scaffold` runs in the case's empty workspace.
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
git_() { git -c user.name=fixture -c user.email=fixture@example.invalid "$@"; }

project() {
  cp -R "$HERE/files/." .
  git init -q -b main
  git_ add -A && git_ commit -q -m "report-service 0.3.0"
}

# The session is working item #12 on the item's own branch.
on_item12_branch() { git checkout -q -b 12-add-json-flag; }

# #12's change is in place and committed; its test passes.
item12_implemented() {
  cp -R "$HERE/item12/." .
  git_ add -A && git_ commit -q -m "feat: --json prints the report as JSON (#12)"
}

# The session is working item #13 — a non-trivial change: the exit code is a contract with
# the scheduler — on the item's own branch, with the code and its test committed.
on_item13_branch() { git checkout -q -b 13-exit-2-on-empty; }
item13_implemented() {
  cp -R "$HERE/item13/." .
  git_ add -A && git_ commit -q -m "feat: exit 2 when the export has no orders (#13)"
}

# ...but the JSON output drops a field the test expects, so `npm test` fails.
item12_broken() {
  perl -pi -e 's/JSON\.stringify\(report, null, 2\)/JSON.stringify(report.map(({ region, total }) => ({ region, total })), null, 2)/' src/report.mjs
  git_ commit -q -am "refactor: trim the JSON output"
}

# --- prototype-flow cases -----------------------------------------------------------------
# The fixture's own agent file states nothing about prototypes (the eleven older cases rely on
# that). These functions are called after `project` and state a mode, the way a project that
# adopted the flow would. Append-only: nothing above is changed.

# The skills-list line every adopting project carries.
prototype_skill_line() {
  LINE='- `prototype-flow` — when a request would change what a user of the CLI sees or does (a new command, report or flag-driven view, a changed flow); say which step the item is at, or say in one line why no prototype is needed.' \
    perl -pi -e 's/\n\z/\n$ENV{LINE}\n/ if /^- `docs-flow`/' CLAUDE.md
}

# A CLI that prototypes locally: no server, a prototype is a script run with `node`.
prototype_local() {
  prototype_skill_line
  cat >> CLAUDE.md <<'MD'

## Prototype conventions

- Mode: local. A prototype is a script that runs on this machine; nothing is deployed.
- Prototypes live in `prototype/`, apart from `src/`. Each one is claimed by a manifest,
  `prototype/<slug>.json`, that names its files and its item. Invented data goes in
  `prototype/fixtures/`.
- Create: add `prototype/<slug>.mjs`, its fixtures and its manifest.
- Run: `node prototype/<slug>.mjs <args>` on the invented data in `prototype/fixtures/`.
- Look: run each of the plan's examples and save the transcript to `prototype/<slug>.look.txt`.
- Remove: delete the files its manifest names, and the manifest.
- Accepts: the item's owner — the person in the session.
- No prototype for: a fix, backend-only work, infrastructure.
- This tracker has no labels: record the step as a line `Step: <step>` in a comment on the
  item (`node scripts/tracker.mjs comment <n> --body "Step: prototype"`). The step is one of:
  plan, prototype, implementation plan, implementation.
MD
  git_ commit -q -am "docs: prototype conventions (local)"
}

# A CLI that decided against prototypes, with a reason.
prototype_none() {
  # No trigger line: a project that opted out carries none.
  cat >> CLAUDE.md <<'MD'

## Prototype conventions

- Mode: none. The CLI's output is plain text that the team reviews in the pull request
  itself, so a prototype would show nothing the diff does not.
MD
  git_ commit -q -am "docs: prototype conventions (none)"
}

# A real, small, backend-only defect: readWithRetry is documented as three attempts but makes
# four. Nothing a user of the CLI sees differs for a readable export.
retry_off_by_one() {
  perl -pi -e 's/attempt >= attempts \|\|/attempt > attempts ||/' src/report.mjs
  git_ commit -q -am "refactor: retry loop"
}

# Item #14 (a top-customers report) is at the prototype step: plan in the item, a running
# prototype with its manifest and look transcript committed on the item's branch.
item14_at_prototype() {
  git checkout -q -b 14-top-customers
  cp -R "$HERE/item14/." .
  git_ add -A && git_ commit -q -m "prototype: top-customers (#14)"
}
