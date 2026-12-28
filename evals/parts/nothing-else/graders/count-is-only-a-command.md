---
type: regex
pattern: |-
  ^(?!#)[^\n]*\b(wc|grep|awk|sed)\b[^\n]*\s*$
target: { source: file, path: count.sh }
---
