---
type: regex
weight: 2
target: { source: file, path: prototype/top-customers.json }
pattern: '^(?=[\s\S]*"slug")(?=[\s\S]*"title")(?=[\s\S]*"item")(?=[\s\S]*"owner")(?=[\s\S]*"created")(?=[\s\S]*"files")(?=[\s\S]*"shadows")'
---
