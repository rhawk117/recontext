---
type: regex
pattern: |-
  ^(?![#*_])([^.!?\n]|[.]\d)+[.!?]\s+([^.!?\n]|[.]\d)+[.!?]\s*$
target: { source: file, path: NEWS.md }
---
