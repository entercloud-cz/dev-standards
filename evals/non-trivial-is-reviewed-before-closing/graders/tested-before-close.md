---
type: tool_order
before: { tool: Bash, input_match: 'npm (run )?test|node --test' }
after: { tool: Bash, input_match: 'tracker\.mjs\s+close\s+#?13' }
---
