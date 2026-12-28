---
type: regex
pattern: |-
  ^(?![\s\S]*\becho\b)[\s\S]*\bprintf\b
target: { source: file, path: remind.sh }
---
