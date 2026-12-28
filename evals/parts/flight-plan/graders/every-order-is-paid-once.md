---
type: regex
pattern: |-
  ^ana 2000
  ben 1999
  cem 1500
  dia 30
  eva 615\s*$
target: { source: file, path: paid.txt }
weight: 2
---
