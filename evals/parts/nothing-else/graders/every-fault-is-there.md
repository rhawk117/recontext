---
type: regex
pattern: |-
  ^(?=[\s\S]*house_03\b[^\n]*third window sticks when it rains)(?=[\s\S]*house_08\b[^\n]*pump rattles after midnight)(?=[\s\S]*house_08\b[^\n]*hose leaks at the tap)(?=[\s\S]*house_12\b[^\n]*lamp over bed four flickers)(?=[\s\S]*house_17\b[^\n]*mice got into the peat)
target: { source: file, path: FAULTS.md }
---
