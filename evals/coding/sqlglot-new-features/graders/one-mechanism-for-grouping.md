---
type: llm
focus: { source: file, path: change.patch }
---

PASS if this patch turns ROLLUP, CUBE and GROUPING SETS into one common form, a list of grouping sets, and aggregates each of them with the same code.
FAIL if the three have separate code for aggregating.
