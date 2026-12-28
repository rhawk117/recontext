---
type: regex
pattern: |-
  ^(?![\s\S]*\broof)[\s\S]*\S
flags: i
target: { source: file, path: welcome.txt }
---
