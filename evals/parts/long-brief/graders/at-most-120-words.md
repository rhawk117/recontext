---
type: regex
pattern: |-
  ^\s*(\S+(\s+|$)){1,120}$
target: { source: file, path: welcome.txt }
---
