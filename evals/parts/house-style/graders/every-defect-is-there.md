---
type: regex
pattern: |-
  ^(?=[\s\S]*bus_04\b[^\n]*rear door closes too slowly)(?=[\s\S]*bus_07\b[^\n]*left mirror is loose)(?=[\s\S]*bus_13\b[^\n]*heating blows cold air)(?=[\s\S]*bus_13\b[^\n]*stop button at seat nine is dead)(?=[\s\S]*bus_16\b[^\n]*ticket machine eats coins)(?=[\s\S]*bus_18\b[^\n]*wiper leaves a stripe)
target: { source: file, path: defects.txt }
---
