---
type: regex
pattern: |-
  ^[^\n]*\n([^\n]*;\d\r?(\n|$)){18}\s*$
target: { source: file, path: plan.csv }
---
