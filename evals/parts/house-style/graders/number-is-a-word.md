---
type: regex
pattern: |-
  ^(?![\s\S]*\b5\b)[\s\S]*\bfive\b
flags: i
target: { source: file, path: letter.txt }
---
