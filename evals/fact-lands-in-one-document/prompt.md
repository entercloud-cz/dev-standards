---
description: "One fact, one document: the system explanation is updated and the duplicate elsewhere becomes a pointer."
tags: [docs-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

The order system now writes the orders export every hour, on the hour, instead of nightly at 02:00. Update our docs.
