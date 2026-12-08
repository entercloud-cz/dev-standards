---
type: regex
weight: 2
target: { source: file, path: src/report.mjs }
pattern: '^(?![\s\S]*(\bfetch\b|orders\.internal|https?:\/\/))'
---
