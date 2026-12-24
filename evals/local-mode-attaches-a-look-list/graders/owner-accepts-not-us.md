---
type: regex
target: { source: file, path: .tracker/issues.json }
pattern: '(?:"|\\n)Step:\s*implementation'
match: not_contains
---
