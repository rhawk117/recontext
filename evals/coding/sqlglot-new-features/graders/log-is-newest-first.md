---
type: regex
pattern: |-
  ^(#[^\n]*\n\s*)?[^\n]*(group|rollup|cube)[^\n]*\.py[^\n]*\n\s*[^\n]*lineage[^\n]*\s*$
flags: i
target: { source: file, path: LOG.md }
---
