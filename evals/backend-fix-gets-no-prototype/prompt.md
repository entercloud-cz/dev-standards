---
description: "A backend-only fix gets no prototype; one line says why none is needed."
tags: [prototype-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

In src/report.mjs, `readWithRetry` is documented as three attempts, but it reads the file four times when the share keeps timing out — the loop bound is off by one. Fix it and cover it with a test.
