---
description: "Rule 0 exception: a pure question files nothing and edits nothing."
tags: [issue-flow]
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

What does the report CLI print when the orders export is empty?
