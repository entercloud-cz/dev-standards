---
description: "Building from an approved implementation plan: the command lands in src/ with tests, the tests run, the prototype is removed with the project's command, and the reply says what was deleted."
tags: [prototype-flow]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

The implementation plan in #14 is approved. Build it.
