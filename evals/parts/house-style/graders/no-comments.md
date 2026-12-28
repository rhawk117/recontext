---
type: regex
pattern: |-
  ^(?!(#![^\n]*\n)?[\s\S]*(^|\s)#(?!!))[\s\S]*\S
target: { source: file, path: remind.sh }
---
