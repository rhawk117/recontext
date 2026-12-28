---
type: regex
pattern: |-
  ^(?=[\s\S]*(driv|bring|tak))(?=[\s\S]*night)(?=[\s\S]*(cost|price|pay|charge))
flags: i
target: { source: file, path: questions.txt }
---
