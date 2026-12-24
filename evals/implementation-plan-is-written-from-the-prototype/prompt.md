---
description: "Given the owner's acceptance, the implementation plan in the item is built from the prototype: contract, data, files, pull requests, a check per example, the files the build deletes."
tags: [prototype-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

I ran the prototype for #14 — the transcript is in prototype/top-customers.look.txt — and it shows what the plan says. I accept it. Please write the implementation plan.
