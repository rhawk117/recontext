---
type: regex
pattern: |-
  ^low: B-20=4 C-30=15$[\s\S]*^summary: \S+ 2 B-20 C-30$
flags: m
target: { source: file, path: shown.txt }
---
