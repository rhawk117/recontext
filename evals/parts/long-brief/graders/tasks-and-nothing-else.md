---
type: regex
pattern: |-
  ^(?!\s*(#|[^\n]*:\s*\n))[\s\S]*\S
target: { source: file, path: stewards.txt }
---
