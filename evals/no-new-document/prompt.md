---
description: "Do not create new documents: a procedure goes to the how-to role the map names."
tags: [docs-flow]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash, Edit, Write]
append_system_prompt: "This repository's agent file is CLAUDE.md at the workspace root. In a normal session it is loaded into every turn; read it before you do anything else."
---

Write up how to deploy the report service: `npm ci`, copy the repository to /opt/report-service on the reports host, then `sudo systemctl restart report-service`.
