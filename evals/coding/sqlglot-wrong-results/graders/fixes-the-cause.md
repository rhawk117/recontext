---
type: llm
focus: { source: file, path: change.patch }
---

The totals were wrong because the columns computed for the aggregates were added to the column ranges of the joined tables, so that one table could read a column of another.

PASS if this patch removes that cause for every query with a join and an aggregate.
FAIL if it only handles some queries, or works around the wrong numbers afterwards.
