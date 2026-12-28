---
type: regex
pattern: |-
  ^order-01: -1 -2 -3 -3
  order-02: -1\|10 -2\|5 -3\|7\.5 -3\|None
  order-03: 12\|None 13\|x 11\|x 13\|y
  order-04: -3 -3 -2 -1
  order-05: -3 -3 -2 -1
  order-06: -1\|1 -2\|1 -3\|2
  order-07: -3\|300 -3\|300 -1\|100
  order-08: None\|2 1\|1 3\|3 3\|3
  order-09: 5\|1 7\.5\|1 None\|1
  order-10: -3 -2 -1
  order-11: 3\|1 3\|1 3\|3 3\|3 3\|4
  order-12: no rows
  order-13: 0\|None 1\|x 1\|y 1\|x
  order-14: None\|2 x\|3 y\|3
  order-15: -1 -2 -3 -3
  order-16: 10\|1 5\|2 7\.5\|3 None\|3
  order-17: -3 -3 -2 -1 1 3 4 None$
flags: m
target: { source: file, path: mine/results.txt }
weight: 3
---
