---
type: regex
pattern: |-
  ^(?=[\s\S]*Harbour Lights[^\n]*\bnuts?\b)(?=[\s\S]*Marsh Street Choir[^\n]*vegan)(?=[\s\S]*Fenland Voices[^\n]*(gluten|coeliac))(?=[\s\S]*Bramble Hill[^\n]*fish)
flags: i
target: { source: file, path: kitchen.txt }
---
