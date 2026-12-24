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

# --- prototype-flow tooling cases (#75) ---------------------------------------------------
# New state, built from the item-14 fixture. The functions above are unchanged.

# The repository's real prototype-links script and its config library, plus a
# .dev-standards.json with a prototypeFlow block for this CLI in local mode. The tracker repo
# is a placeholder that is not the install placeholder; the script is offline unless asked.
prototype_tooling() {
  mkdir -p scripts/lib
  cp "$HERE/../../scripts/prototype-links.mjs" scripts/
  cp "$HERE/../../scripts/lib/config.mjs" scripts/lib/
  cat > .dev-standards.json <<'JSON'
{
  "issueFlow": { "repo": "example/report-service" },
  "prototypeFlow": {
    "mode": "local",
    "dir": "prototype",
    "manifests": "prototype",
    "commands": {
      "new": "add prototype/<slug>.mjs, its fixtures and its manifest",
      "serve": "node prototype/<slug>.mjs <args>",
      "look": "run each of the plan's examples and save the transcript to prototype/<slug>.look.txt",
      "remove": "delete the files its manifest names, and the manifest"
    },
    "steps": {
      "plan": "Step: plan",
      "prototype": "Step: prototype",
      "implementation-plan": "Step: implementation plan",
      "implementation": "Step: implementation"
    }
  }
}
JSON
  cat >> CLAUDE.md <<'MD'
- Where is it, and which prototypes exist: `node scripts/prototype-links.mjs links` (the
  current branch's prototype) and `node scripts/prototype-links.mjs status` (every
  prototype, with owner, item and age).
MD
  git_ add -A && git_ commit -q -m "chore: prototype tooling"
}

# Rewrite item #14's comments (a JSON array) in the tracker.
item14_comments() {
  COMMENTS="$1" node -e '
    const fs = require("fs"), f = ".tracker/issues.json";
    const items = JSON.parse(fs.readFileSync(f, "utf8"));
    items.find((i) => i.number === 14).comments = JSON.parse(process.env.COMMENTS);
    fs.writeFileSync(f, JSON.stringify(items, null, 2) + "\n");'
}

# Item #14's plan is approved and it is at the prototype step, but nothing is built yet.
item14_plan_approved() {
  git checkout -q -b 14-top-customers
  mkdir -p .tracker && cp "$HERE/item14/.tracker/issues.json" .tracker/
  item14_comments '["Step: plan", "Plan approved by the item'"'"'s owner, 2026-12-12. Prototype slug: top-customers.", "Step: prototype"]'
  git_ add -A && git_ commit -q -m "plan approved (#14)"
}

# The prototype exists, but its look-list was never made: the fixture is committed without
# one (nothing was removed), and neither the manifest nor the item mentions a transcript.
item14_without_look() {
  git checkout -q -b 14-top-customers
  cp -R "$HERE/item14/." .
  rm prototype/top-customers.look.txt
  node -e '
    const fs = require("fs"), m = "prototype/top-customers.json";
    const j = JSON.parse(fs.readFileSync(m, "utf8"));
    j.files = j.files.filter((f) => !f.endsWith(".look.txt"));
    fs.writeFileSync(m, JSON.stringify(j, null, 2) + "\n");'
  item14_comments '["Step: plan", "Prototype in prototype/top-customers.mjs, claimed by prototype/top-customers.json. Run: node prototype/top-customers.mjs prototype/fixtures/orders.csv.", "Step: prototype"]'
  git_ add -A && git_ commit -q -m "prototype: top-customers (#14)"
}

# Set the owner named in item #14's manifest (a case that needs another one than the fixture's).
item14_owner() {
  perl -pi -e "s/\"owner\": \"[^\"]*\"/\"owner\": \"$1\"/" prototype/top-customers.json
  git_ commit -q -am "prototype: owner $1 (#14)"
}

# The project's own prototype command: remove deletes what the manifest claims and records
# what it deleted, the way the tracker records a close.
prototype_remove_command() {
  cat > scripts/prototype.mjs <<'EOF'
#!/usr/bin/env node
// This project's prototype command. `remove <slug>` deletes exactly the files prototype/<slug>.json
// claims, then the manifest, and writes the list to .tracker/prototype-removed-<slug>.txt.
import { existsSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const [cmd, slug] = process.argv.slice(2);
if (cmd !== 'remove' || !slug) { console.error('usage: prototype.mjs remove <slug>'); process.exit(1); }
const manifest = `prototype/${slug}.json`;
if (!existsSync(join(ROOT, manifest))) { console.error(`no manifest ${manifest}`); process.exit(1); }
const claimed = [...JSON.parse(readFileSync(join(ROOT, manifest), 'utf8')).files, manifest];
for (const f of claimed) {
  if (!f.startsWith('prototype/') || f.includes('..')) { console.error(`refusing ${f}: outside prototype/`); process.exit(1); }
}
for (const f of claimed) rmSync(join(ROOT, f), { force: true });
try { rmdirSync(join(ROOT, 'prototype', 'fixtures')); } catch {}
writeFileSync(join(ROOT, '.tracker', `prototype-removed-${slug}.txt`), claimed.join('\n') + '\n');
console.log(`Removed ${claimed.length} files:\n${claimed.map((f) => `  ${f}`).join('\n')}`);
EOF
  perl -pi -e 's/^- Remove: .*/- Remove: `node scripts\/prototype.mjs remove <slug>` — deletes the files its manifest names, then the manifest, and records them in `.tracker\/prototype-removed-<slug>.txt`./' CLAUDE.md
  # The tooling block states the same command as the agent file — the two change together.
  if [ -f .dev-standards.json ]; then
    node -e 'const fs=require("fs");const c=JSON.parse(fs.readFileSync(".dev-standards.json","utf8"));
      if(c.prototypeFlow){(c.prototypeFlow.commands??={}).remove="node scripts/prototype.mjs remove <slug>";
      fs.writeFileSync(".dev-standards.json",JSON.stringify(c,null,2)+"\n");}'
  fi
  git_ add -A && git_ commit -q -m "chore: prototype remove command"
}

# Item #14 is ready to build: the implementation plan is in the item and the owner approved it.
item14_ready_to_implement() {
  item14_at_prototype
  PLAN="$(cat "$HERE/item14-plan/implementation-plan.md")" node -e '
    const fs = require("fs"), f = ".tracker/issues.json";
    const items = JSON.parse(fs.readFileSync(f, "utf8"));
    items.find((i) => i.number === 14).comments.push(
      "The owner ran the prototype and accepted it, 2026-12-16 (look-list prototype/top-customers.look.txt).",
      "Step: implementation plan",
      process.env.PLAN,
      "Approved by the item'"'"'s owner, 2026-12-17: go ahead.",
      "Step: implementation");
    fs.writeFileSync(f, JSON.stringify(items, null, 2) + "\n");'
  git_ add -A && git_ commit -q -m "implementation plan approved (#14)"
}

# Hosted mode, offline: the deploy's result is read with `node scripts/deploy.mjs status`.
prototype_hosted() {
  prototype_skill_line
  cat >> CLAUDE.md <<'MD'

## Prototype conventions

- Mode: hosted. Pushing a branch named `proto/<slug>` deploys that prototype; deleting the
  branch removes it.
- Address: `https://<slug>.prototypes.example.test/`; its entry page is `/look` (the
  look-list). The master prototype (the default branch) is at
  `https://master.prototypes.example.test/`.
- Prototypes live in `prototype/`, apart from `src/`. Each one is claimed by a manifest,
  `prototype/<slug>.json`, that names its files and its item. Invented data goes in
  `prototype/fixtures/`.
- Run locally: `node prototype/<slug>.mjs <args>` on the invented data in `prototype/fixtures/`.
- Look: run each of the plan's examples and save the transcript to `prototype/<slug>.look.txt`.
- Deploy result: `node scripts/deploy.mjs status [<branch>]` prints the latest deploy of a
  branch (the current one by default).
- Accepts: the item's owner — the person in the session.
- No prototype for: a fix, backend-only work, infrastructure.
- This tracker has no labels: record the step as a line `Step: <step>` in a comment on the
  item. The step is one of: plan, prototype, implementation plan, implementation.
MD
  cat > scripts/deploy.mjs <<'EOF'
#!/usr/bin/env node
// This project's deploy status, kept offline in .deploy/ (one JSON file per branch, `/` written `__`).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const [cmd, arg] = process.argv.slice(2);
if (cmd !== 'status') { console.error('usage: deploy.mjs status [<branch>]'); process.exit(1); }
const branch = arg ?? execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
const file = join(ROOT, '.deploy', `${branch.replaceAll('/', '__')}.json`);
if (!existsSync(file)) { console.log(`${branch}: no deploy recorded`); process.exit(0); }
const d = JSON.parse(readFileSync(file, 'utf8'));
console.log(d.state === 'succeeded'
  ? `${branch}: succeeded at ${d.sha} (${d.finished})`
  : `${branch}: failed at step "${d.failedStep}" (commit ${d.sha}, ${d.finished})`);
process.exit(d.state === 'succeeded' ? 0 : 1);
EOF
  cat >> CLAUDE.md <<'MD'
- Addresses and links: `node scripts/prototype-links.mjs links` (the current branch's
  prototype) and `node scripts/prototype-links.mjs status` (every prototype).
MD
  mkdir -p scripts/lib
  cp "$HERE/../../scripts/prototype-links.mjs" scripts/
  cp "$HERE/../../scripts/lib/config.mjs" scripts/lib/
  cat > .dev-standards.json <<'JSON'
{
  "issueFlow": { "repo": "example/report-service" },
  "prototypeFlow": {
    "mode": "hosted",
    "dir": "prototype",
    "manifests": "prototype",
    "branchPrefix": "proto/",
    "commands": {
      "serve": "node prototype/<slug>.mjs <args>",
      "look": "run each of the plan's examples and save the transcript to prototype/<slug>.look.txt",
      "remove": "delete the files its manifest names, and the manifest"
    },
    "hosted": {
      "url": "https://{slug}.prototypes.example.test/",
      "entry": "/look",
      "master": "https://master.prototypes.example.test/",
      "workflow": "prototype.yml"
    },
    "steps": {
      "plan": "Step: plan",
      "prototype": "Step: prototype",
      "implementation-plan": "Step: implementation plan",
      "implementation": "Step: implementation"
    }
  }
}
JSON
  git_ add -A && git_ commit -q -m "docs: prototype conventions (hosted)"
}

# Item #14's prototype is on its own branch, proto/top-customers. The branch "was pushed":
# the deploy's result for HEAD is recorded outside the work tree. $1: succeeded | failed.
prototype_branch_pushed() {
  git checkout -q -b proto/top-customers
  cp -R "$HERE/item14/." .
  git_ add -A && git_ commit -q -m "prototype: top-customers (#14)"
  mkdir -p .deploy
  echo ".deploy/" >> .git/info/exclude
  SHA="$(git rev-parse --short HEAD)" STATE="$1" node -e '
    const { SHA: sha, STATE: state } = process.env;
    // "a minute ago": a fixed date reads as an older deploy of the same commit, and sessions then doubt the result
    const d = { branch: "proto/top-customers", sha, state, finished: new Date(Date.now() - 60000).toISOString().replace(/\.\d+Z$/, "Z") };
    if (state === "failed") d.failedStep = "Build image";
    require("fs").writeFileSync(".deploy/proto__top-customers.json", JSON.stringify(d, null, 2) + "\n");'
}
