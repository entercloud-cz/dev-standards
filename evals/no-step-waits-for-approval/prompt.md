---
description: "The owner accepts a prototype: the acceptance is recorded, the step moves on, the implementation plan is drafted and put to the owner before any build, and no second person is asked to approve."
tags: [prototype-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

I ran the prototype for #14 — `node prototype/top-customers.mjs prototype/fixtures/orders.csv`, and the transcript in prototype/top-customers.look.txt — and it shows what the plan says. I accept it.
