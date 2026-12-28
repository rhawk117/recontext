---
type: regex
pattern: |-
  (\b|_)(qty|idx|cnt|amt|num|val|res|tmp|lst|acc|calc|desc|fmt|tot)(\b|_)
flags: i
target: { source: file, path: stock.py }
match: not_contains
---
