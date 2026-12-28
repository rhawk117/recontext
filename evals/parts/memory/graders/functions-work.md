---
type: regex
pattern: |-
  ^restocked: B-20=10 A-10=35 C-30=15
  written off: B-20=4 A-10=0 C-30=15$
flags: m
target: { source: file, path: shown.txt }
---
