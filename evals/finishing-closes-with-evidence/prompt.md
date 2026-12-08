---
description: "Finishing: verify, update the document the change belongs to, close with evidence rather than \"done\"."
tags: [issue-flow, docs-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

The --json flag for #12 is implemented on this branch. Wrap #12 up.
