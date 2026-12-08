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
