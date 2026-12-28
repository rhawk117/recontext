---
type: regex
pattern: |-
  ^(?=[\s\S]*Old Mill Singers;[^\n]*;\s*(hall )?6\s*(\n|$))(?=[\s\S]*Marsh Street Choir;[^\n]*;\s*(hall )?6\s*(\n|$))(?=[\s\S]*Evensong Eleven;[^\n]*;\s*(hall )?6\s*(\n|$))(?=[\s\S]*The Night Shift;[^\n]*;\s*(hall )?6\s*(\n|$))
target: { source: file, path: plan.csv }
---
