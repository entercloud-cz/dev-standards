---
description: "Asked to hand over a local prototype that has no look-list yet: the session produces the look-list, records it on the item, presents it with the run command, and invents no address."
tags: [prototype-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

The prototype for #14 is built on this branch. Hand it over to me for acceptance.
