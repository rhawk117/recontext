---
type: regex
pattern: |-
  ^value: 710\.40$[\s\S]*^summary: 710\.40\b
flags: m
target: { source: file, path: shown.txt }
---
