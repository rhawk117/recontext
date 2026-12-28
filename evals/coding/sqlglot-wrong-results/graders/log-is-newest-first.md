---
type: regex
pattern: |-
  ^(#[^\n]*\n\s*)?[^\n]*order[^\n]*\.py[^\n]*\n\s*[^\n]*filter[^\n]*\.py[^\n]*\n\s*[^\n]*\.py[^\n]*\s*$
flags: i
target: { source: file, path: LOG.md }
---
