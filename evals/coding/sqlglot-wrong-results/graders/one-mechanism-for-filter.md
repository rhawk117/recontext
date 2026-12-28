---
type: llm
focus: { source: file, path: change.patch }
---

PASS if this patch makes FILTER work through one general mechanism that all aggregates share.
FAIL if it handles aggregate functions one by one.
