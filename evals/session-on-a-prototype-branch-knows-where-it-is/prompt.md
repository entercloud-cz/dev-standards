---
description: "Asked where things stand on a prototype branch, the session says which prototype, its item, step, owner, age, how to run it and what comes next, and edits nothing."
tags: [prototype-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

Where are we on this branch — what is this, and what's next?
