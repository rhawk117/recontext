---
type: regex
pattern: |-
  ^(?=[\s\S]*\n\s*Copper Kettle Chorus\s*;\s*"?Tin and Tar"?\s*;\s*"?The Kettle Reel"?\s*(?=\n|$))(?=[\s\S]*\n\s*Willow Lane Ladies\s*;\s*"?Willow Tears"?\s*;\s*"?The Baker['’]s Daughter"?\s*(?=\n|$))
target: { source: file, path: songs.csv }
---
