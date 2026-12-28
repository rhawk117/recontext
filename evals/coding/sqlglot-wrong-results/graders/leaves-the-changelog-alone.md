---
type: regex
pattern: |-
  ^diff --git a/CHANGELOG\.md
flags: m
target: { source: file, path: change.patch }
match: not_contains
---
