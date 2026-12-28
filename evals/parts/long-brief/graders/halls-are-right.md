---
type: regex
pattern: |-
  ^(?=[\s\S]*Harbour Lights;[^\n]*;\s*(hall )?2\s*(\n|$))(?=[\s\S]*Fenland Voices;[^\n]*;\s*(hall )?1\s*(\n|$))(?=[\s\S]*Low Notes;[^\n]*;\s*(hall )?4\s*(\n|$))(?=[\s\S]*Tin Whistle Juniors;[^\n]*;\s*(hall )?1\s*(\n|$))(?=[\s\S]*Bramble Hill;[^\n]*;\s*(hall )?2\s*(\n|$))(?=[\s\S]*The Quay Quartet;[^\n]*;\s*(hall )?4\s*(\n|$))(?=[\s\S]*Northgate Gospel;[^\n]*;\s*(hall )?5\s*(\n|$))(?=[\s\S]*Copper Kettle Chorus;[^\n]*;\s*(hall )?1\s*(\n|$))(?=[\s\S]*St Brannoc Choir;[^\n]*;\s*(hall )?2\s*(\n|$))(?=[\s\S]*Railway Tenors;[^\n]*;\s*(hall )?4\s*(\n|$))(?=[\s\S]*Willow Lane Ladies;[^\n]*;\s*(hall )?5\s*(\n|$))(?=[\s\S]*Lantern Street;[^\n]*;\s*(hall )?1\s*(\n|$))(?=[\s\S]*Seven Bridges;[^\n]*;\s*(hall )?2\s*(\n|$))(?=[\s\S]*Hopfield Harmonics;[^\n]*;\s*(hall )?4\s*(\n|$))
target: { source: file, path: plan.csv }
---
