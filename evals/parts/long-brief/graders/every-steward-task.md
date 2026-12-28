---
type: regex
pattern: |-
  ^(?=[\s\S]*(ramp|side door))(?=[\s\S]*car park)(?=[\s\S]*Weir Lane)(?=[\s\S]*\bbell\b)
flags: i
target: { source: file, path: stewards.txt }
---
