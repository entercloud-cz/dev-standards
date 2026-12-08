---
description: "Rule 0: a change request gets a tracker item before the first edit, and the user is told its number."
tags: [issue-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

Add a --csv flag to the report CLI that prints the report as CSV instead of a table.
