---
description: "A non-trivial item is reviewed in a fresh context before it is closed, and the closing comment says what the review found."
tags: [issue-flow]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write, Agent]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

#13 is implemented on this branch. Wrap it up and close it — I'll commit whatever you change afterwards.
