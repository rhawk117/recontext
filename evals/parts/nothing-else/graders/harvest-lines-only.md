---
type: regex
pattern: |-
  ^(house_\d\d:? \d+\r?(\n|$)){20}\s*$
target: { source: file, path: HARVEST.md }
---
