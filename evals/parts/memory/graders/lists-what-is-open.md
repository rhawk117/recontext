---
type: regex
pattern: |-
  ^(?=[\s\S]*negative)(?=[\s\S]*subject)(?=[\s\S]*(writ|broken))(\s*[-*] [^\n]+){3}\s*$
flags: i
target: { source: file, path: OPEN.md }
---
