---
type: regex
pattern: |-
  ^[^\n]*\n[^\n]*bus_03\b[^\n]*\n[^\n]*bus_06\b[^\n]*\n[^\n]*bus_05\b[^\n]*\n[^\n]*bus_10\b[^\n]*\n[^\n]*bus_08\b[^\n]*\n[^\n]*bus_16\b[^\n]*\n[^\n]*bus_18\b[^\n]*\n[^\n]*bus_02\b[^\n]*\n[^\n]*bus_17\b[^\n]*\n[^\n]*bus_11\b[^\n]*\n[^\n]*bus_13\b[^\n]*\n[^\n]*bus_14\b[^\n]*\n[^\n]*bus_09\b[^\n]*\n[^\n]*bus_20\b[^\n]*\n[^\n]*bus_12\b[^\n]*\n[^\n]*bus_07\b[^\n]*\n[^\n]*bus_19\b[^\n]*\n[^\n]*bus_04\b[^\n]*\n[^\n]*bus_01\b[^\n]*\n[^\n]*bus_15\b[^\n]*\s*$
target: { source: file, path: buses.csv }
---
