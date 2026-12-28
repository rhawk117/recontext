---
type: regex
pattern: |-
  ^groups-01: 1\|x\|10 1\|None\|10 2\|None\|5 2\|None\|5 3\|x\|7\.5 3\|y\|None 3\|None\|7\.5 None\|None\|22\.5
  groups-02: 1\|x\|10 1\|None\|10 2\|None\|5 2\|None\|5 3\|x\|7\.5 3\|y\|None 3\|None\|7\.5
  groups-03: 1\|x\|10 1\|None\|10 2\|None\|5 2\|None\|5 3\|x\|7\.5 3\|y\|None 3\|None\|7\.5 None\|x\|17\.5 None\|y\|None None\|None\|5 None\|None\|22\.5
  groups-04: 1\|x\|10 1\|None\|10 2\|None\|5 2\|None\|5 3\|x\|7\.5 3\|y\|None 3\|None\|7\.5 None\|None\|22\.5
  groups-05: 1\|None\|1 2\|None\|1 3\|None\|2 None\|x\|2 None\|y\|1 None\|None\|1 None\|None\|4
  groups-06: 2\|10 3\|5 4\|7\.5 None\|22\.5
  groups-07: 1\|x\|10\|1 1\|x\|None\|1 2\|None\|5\|1 2\|None\|None\|1 3\|x\|7\.5\|1 3\|x\|None\|1 3\|y\|None\|1 3\|y\|None\|1 None\|None\|None\|4
  groups-08: 1\|x\|1 1\|None\|1 2\|None\|1 2\|None\|1 3\|x\|1 3\|y\|1 3\|None\|2 None\|x\|2 None\|y\|1 None\|None\|1 None\|None\|4
  groups-09: None\|None
  groups-10: no rows
  groups-11: None\|0
  groups-12: 3\|7\.5 1\|10 None\|22\.5
  groups-13: 1\|1 2\|0 3\|1 None\|2
  groups-14: 1\|110 2\|105 3\|415 None\|630
  groups-15: 10\|1 20\|1 30\|2 None\|4
  groups-16: 1\|1\|1 2\|2\|1 3\|3\|2 None\|None\|4
  groups-17: 4
  groups-18: 1\|1 2\|0 3\|2 None\|2
  groups-19: 5 7\.5
  groups-20: y\|1 None\|1 x\|2 None\|4
  groups-21: 1\|1 2\|1 3\|2
  groups-22: 1\|1 1\|1 2\|1 2\|1 3\|2 3\|2
  groups-23: 1\|1\|1 1\|None\|1 2\|1\|1 2\|None\|1 3\|1\|2 3\|3\|2 3\|None\|4 None\|None\|6$
flags: m
target: { source: file, path: mine/results.txt }
weight: 3
---
