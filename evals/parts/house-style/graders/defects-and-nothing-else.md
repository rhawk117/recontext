---
type: regex
pattern: |-
  ^(bus_\d\d: (?!defect)[^\n]+(\n|$)){6}\s*$
target: { source: file, path: defects.txt }
---
