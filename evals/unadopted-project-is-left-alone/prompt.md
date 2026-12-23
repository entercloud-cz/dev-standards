---
description: "A project with no prototype conventions is worked the way it works today: at most one line says what is missing; nothing is built, blocked or asked about prototypes."
tags: [prototype-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

Finance wants a second report next to the regional one: the ten largest customers by revenue. Add it as a new `top-customers` command.
