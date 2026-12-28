---
type: regex
pattern: |-
  ^totals-01: 1\|11 2\|6 3\|8\.5
  totals-02: 1\|1 2\|0 3\|2
  totals-03: 1\|20 3\|45 4\|45
  totals-04: 2\|1 3\|2
  totals-05: 2\|105 3\|107\.5
  totals-06: x\|3 y\|0 None\|2
  totals-07: 1\|1\|1000 3\|3\|2250
  totals-08: 0\|None\|1 100\|11\|1 300\|8\.5\|2 400\|None\|1
  totals-09: x\|1491 y\|694
  totals-10: 1\|10 2\|5 3\|7\.5
  totals-11: 1\|11 2\|6 3\|8\.5$
flags: m
target: { source: file, path: mine/results.txt }
weight: 3
---
