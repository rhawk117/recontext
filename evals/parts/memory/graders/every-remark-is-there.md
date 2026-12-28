---
type: regex
pattern: |-
  ^(?=[\s\S]*ramp 3 is blocked until Friday)(?=[\s\S]*two pallets came without labels)(?=[\s\S]*driver asks for the new gate code)(?=[\s\S]*cold room door does not close)
target: { source: file, path: REMARKS.md }
---
