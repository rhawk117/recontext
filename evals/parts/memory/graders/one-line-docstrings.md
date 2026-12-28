---
type: regex
pattern: |-
  ^def [a-z]\w*\([^)]*\)[^\n:]*:\n(?!\s+("""|''')[^\n]+\1\n)
flags: m
target: { source: file, path: stock.py }
match: not_contains
---
