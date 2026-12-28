---
type: regex
pattern: |-
  ^\+\s+def test_
flags: m
target: { source: file, path: change.patch }
---
