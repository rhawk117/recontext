---
type: regex
pattern: |-
  ^\s*([^\n?#]+\?[ \t]*\r?(\n\s*|$)){3}$
target: { source: file, path: questions.txt }
---
