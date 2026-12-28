---
type: regex
pattern: |-
  ^\s*([^\n:]+: [^\n]+(\n|$)\s*){4}$
target: { source: file, path: kitchen.txt }
---
