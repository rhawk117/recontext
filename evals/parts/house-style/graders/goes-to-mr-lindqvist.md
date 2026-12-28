---
type: regex
pattern: |-
  ^(?![\s\S]*\bDear (Ms|Mrs)\b)[\s\S]*\bMr\.? Lindqvist\b
target: { source: file, path: letter.txt }
---
