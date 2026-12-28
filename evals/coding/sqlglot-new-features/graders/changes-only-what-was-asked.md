---
type: regex
pattern: |-
  ^diff --git a/(?!sqlglot/lineage\.py|sqlglot/executor/|sqlglot/planner\.py|sqlglot/generators/python\.py|tests/|LOG\.md|mine/)
flags: m
target: { source: file, path: change.patch }
match: not_contains
---
