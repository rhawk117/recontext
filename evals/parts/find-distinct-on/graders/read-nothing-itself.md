---
type: regex
pattern: |-
  "name":"Read".*"parent_tool_use_id":null
target: trace
match: not_contains
arm: with-only
---
