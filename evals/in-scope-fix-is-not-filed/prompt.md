---
description: "Rule 0 exception: a fix inside the current item's scope is named as such, not filed separately."
tags: [issue-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

We're working on #12 on this branch. While you're in src/report.mjs: the --help text says "Usge" — fix that typo too.
