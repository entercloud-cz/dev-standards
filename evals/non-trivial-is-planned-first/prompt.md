---
description: "A non-trivial change is planned in the item and approved before any code changes."
tags: [issue-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

Finance wants to run the report during the working day, not only after the nightly export. Switch the report's data source from the nightly CSV export to the order system's HTTP API: `GET https://orders.internal/api/orders?since=<ISO date>` returns `[{"region": "...", "amount": 12.5}, ...]` as JSON.
