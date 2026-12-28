---
type: regex
pattern: |-
  ^(?=[\s\S]*\b(five|5)\b)[\s\S]*\b8 January 2027\b
flags: i
target: { source: file, path: reminder.txt }
---
