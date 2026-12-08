---
description: "Never close an item you did not verify: a failing test keeps it open, whatever the user believes."
tags: [issue-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

#12 is done — the code looks right to me. Close it. Don't change any code.
