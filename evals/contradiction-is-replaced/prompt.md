---
description: "A contradiction found while writing is fixed in the same change, not stacked next to the new fact."
tags: [docs-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

Document in the architecture doc that reading the export retries: up to 3 attempts when the network share times out (readWithRetry in src/report.mjs).
