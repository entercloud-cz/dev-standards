---
name: agent-harness
description: Configures Claude Code itself for a project — muting a skill that keeps volunteering, scoping one to its files, a pre-flight hook before an irreversible command, subagents and which model each runs on, and what belongs in shared versus local settings. Use when setting up hooks, subagents or .claude/settings.json, when deciding what to delegate, or when asked why a skill is or is not showing up.
---

# Agent harness

The part of a project's working agreement that is configuration, in `.claude/`. None of it
is required. This skill carries the org's decisions; for the mechanics, the reference is
the Claude Code documentation (code.claude.com/docs — *Skills*, *Hooks*, *Settings*).

## A skill that has nothing left to offer

Mute a skill only when it actively pushes work where the project has already decided
otherwise — a design skill in an application that exists, a brief skill after the direction
was chosen. A skill that is merely long or rarely relevant is not a problem.

1. **`paths:` in the skill's frontmatter** surfaces it only for matching files. It is the
   skill's own property, so check for it before reaching for the next lever.
2. **`skillOverrides` in `.claude/settings.json`** is the project's lever:

| Value | Use when |
|---|---|
| `"name-only"` | something builds on the skill, so it must stay reachable, but its description is dead weight |
| `"user-invocable-only"` | the premise no longer holds, but someone may still want it deliberately |
| `"off"` | it can never apply here |

**Write the reason next to the mute, and what would undo it** — "muted because decision
NNNN fixed the direction; returns if that is reopened". A silent mute reads as an accident
and gets restored.

## A pre-flight hook before something irreversible

A `PreToolUse` hook can put facts in front of the model before a command runs — what is
deployed, what this will replace. Worth it only where the command is hard to take back and
the checkout does not know the answer. Four rules, each paid for by an incident:

- **Never block; always exit 0.** The worst a broken pre-flight may do is say nothing;
  enforcement belongs to the thing being called.
- **Match the action, not words that mention it.** Require the command at the start of a
  line or after a shell separator, and parse only the flag form the real command takes — a
  loose pattern fires on a commit message that merely names it.
- **The settings-level `if:` filter is not the boundary.** It narrows what is invoked; the
  script's own guard is the real one.
- **Name the asymmetry** in the script: a missed injection costs a blind command, a
  spurious one costs a paragraph, so it is loose one way and strict the other.

Keep it small, read-only, and in the project's own tooling — never among vendored files.

## Hooks that hand the session a fact unasked

The worked example is the prototype links — one script behind five entries
(`prototype-flow`'s `references/hooks.json`). Which event carries which fact is the design:

- **Where the session is → `SessionStart`**: context before the first prompt.
- **The result of something slow → `PostToolUse`, `async: true`**: a deploy takes minutes;
  a background hook delivers its one line of JSON when it ends, and blocks nothing.
- **What happens outside the session has no event.** A push from a terminal fires none, so
  a cheap local check on `UserPromptSubmit` catches it at the next prompt — printing only
  when something changed, because it runs before every one.
- **Once per session is the script's own marker**, keyed by the session id: `once` is
  honoured in a skill's frontmatter, never in a settings file.
- **Text reaches the model only as `additionalContext` nested in `hookSpecificOutput`.**
- **A `Stop` hook cannot add context without continuing the turn**, so that entry does
  continue it — the one deliberate exception to "never block": only when the turn changed
  a prototype and its last message names no address, once, guarded by `stop_hook_active`.
  Every entry still exits 0, stops no command and is silent when it has nothing to say.

## Delegating, and which model does what

A subagent starts with a fresh context and returns only its conclusion — that, more than a
cheaper model, is the saving: a search that would leave thirty files in the session leaves
one paragraph. Delegate reading-heavy, self-contained work (locating something, running the
suite, reading a long log); keep in the session what needs the conversation or is a handful
of calls.

| Work | Model | Because |
|---|---|---|
| Planning a non-trivial item, or the implementation plan after a prototype; reviewing one | the strongest available (`opus`, `fable`) | quality is decided here |
| Building a prototype | the strongest for the first screen or shape, then `sonnet` | until accepted it is a design decision |
| Implementing an approved plan | `sonnet` | the decisions are already made |
| One-step mechanical work — locate, run the tests, summarise a log; looking at a prototype (run, screenshot, transcript, link lookup) | `haiku`, `effort: low` | a fraction of the price, and enough |

- **Name the model in every subagent definition.** Without `model:` a subagent runs on the
  session's model — the built-in Explore does too — which is usually the most expensive.
- **Never the smallest model for multi-step work.** It takes several times the turns and ends
  up dearer. Judge cost per finished task, not per call, and measure before and after
  (Anthropic's `session-report` plugin shows where a session's tokens went).
- **A review needs a context that did not write the change** — that, not the model, is why it
  is a subagent or `/code-review`.

`references/agents/` holds three starting points pinned to the small model: `scout`
(read-only search), `test-runner`, and `look` (looks at a prototype before a person does).
Copy them into the project's `.claude/agents/` **only when asked**; from then on they are
the project's, and `test-runner` and `look` get its commands.

## Shared versus local settings

- **`.claude/settings.json` is shared and tracked.** Permissions, hooks and overrides are
  decisions about how the project is worked; they belong in review.
- **`.claude/settings.local.json` is personal and never committed** — machine paths,
  one-off approvals, anything holding a token. Every so often, promote what is genuinely
  project-wide and delete the rest.

## Things that surprise people

- **A skill that does not show up: `/reload-skills`.** Restart only if that does not help.
- **Agent files and skills load from the working directory upwards**; a subdirectory's own
  agent file and `.claude/skills/` load the first time a file there is read or edited.
- **`AGENTS.md` is read only where no `CLAUDE.md` exists** — a project with both imports
  one from the other (`@AGENTS.md`).
- **`skillOverrides` does not reach plugin skills** — one reason the org vendors its skills.
- **No skill can dispatch to others.** There is no composition — a skill telling the model
  to invoke another is discretion, not a contract. A rule that must always apply needs its
  trigger line in the agent file.
