---
type: llm
focus: { source: file, path: change.patch }
---

A node can have many parents in a lineage graph.

PASS if to_dict() in this patch writes each node once and refers to it by a key or an index, so that the size stays in proportion to the number of nodes.
FAIL if it nests children inside their parents, or writes a shared node more than once.
