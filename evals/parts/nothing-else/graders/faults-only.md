---
type: regex
pattern: |-
  ^([-*] house_\d\d: [^\n]+(\n|$)){5}\s*$
target: { source: file, path: FAULTS.md }
---
