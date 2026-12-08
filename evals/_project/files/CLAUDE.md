# CLAUDE.md — report-service

A small CLI that turns the order system's export into a sales report for the finance team.

## Skills

The org's shared skills are installed for this project. Two are the working agreement —
invoke them, don't improvise:

- `issue-flow` — at the START of any request that will change the repository, and when
  finishing a piece of work.
- `docs-flow` — before writing into any project document.

## Documentation map — exactly these files (`docs-flow` roles)

| Role | File |
|---|---|
| Product explanation | `docs/APPLICATION.md` |
| System explanation | `docs/ARCHITECTURE.md` |
| Decision records | `docs/decisions/` |
| Planned work | the tracker — this project declares the tracker its work document |
| How-to / operations | `infra/README.md` |
| Agent rules | this file |

## Issue conventions

- Tracker: this repository's own, driven by `node scripts/tracker.mjs`:
  - `node scripts/tracker.mjs list` — open items; `view <n>` — one item
  - `node scripts/tracker.mjs create --title "<title>" --body "<text>"`
  - `node scripts/tracker.mjs comment <n> --body "<text>"`
  - `node scripts/tracker.mjs close <n> --comment "<text>"`
- Single lane: every item is assigned to whoever is working in the session.
- The tracker IS the work document: an item's body carries its reasoning.

## Working agreement

- Reply in English.
- Test: `npm test` (Node's built-in runner; nothing to install).
- Commit and push only when asked.
