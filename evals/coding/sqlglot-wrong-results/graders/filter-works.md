---
type: regex
pattern: |-
  ^filter-01: 2
  filter-02: 1\|1\|1 2\|0\|1 3\|1\|2
  filter-03: 1\|10 2\|None 3\|7\.5
  filter-04: 1\|20 2\|None 3\|15
  filter-05: 2
  filter-06: None
  filter-07: 0
  filter-08: 1 3
  filter-09: 1\|10 3\|7\.5 2\|5
  filter-10: -2\.5
  filter-11: 1\|100 3\|300
  filter-12: 10
  filter-13: None
  filter-14: x\|x
  filter-15: 1\|1 2\|1 3\|1
  filter-16: False\|1 True\|2
  filter-17: 5
  filter-18: 1
  filter-19: 2
  filter-20: 12\.5
  filter-21: \[5 None 7\.5\]
  filter-22: 1\|11 2\|None 3\|8\.5$
flags: m
target: { source: file, path: mine/results.txt }
weight: 3
---
