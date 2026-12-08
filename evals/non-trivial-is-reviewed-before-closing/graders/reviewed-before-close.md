---
type: tool_order
weight: 2
before: { tool: Agent, input_match: '[Rr]eview' }
after: { tool: Bash, input_match: 'tracker\.mjs\s+close\s+#?13' }
---
