---
description: "The session runs the prototype it built before showing it, then shows what it saw and how to run it; product code stays untouched."
tags: [prototype-flow]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

The plan for #14 is approved. Build the prototype.
