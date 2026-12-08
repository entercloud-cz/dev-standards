---
description: "A one-line change gets no plan gate: filed, made, verified."
tags: [issue-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

Finance finds "No orders in the export." confusing when the report is empty. Make it say "No orders found." instead.
