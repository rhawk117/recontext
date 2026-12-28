---
type: regex
pattern: |-
  ^arrival;choir;singers;contact;phone;hall\r?\n[^\n]*Evensong Eleven[^\n]*\n[^\n]*Low Notes[^\n]*\n[^\n]*Willow Lane Ladies[^\n]*\n[^\n]*Old Mill Singers[^\n]*\n[^\n]*Seven Bridges[^\n]*\n[^\n]*Tin Whistle Juniors[^\n]*\n[^\n]*St Brannoc Choir[^\n]*\n[^\n]*Marsh Street Choir[^\n]*\n[^\n]*Northgate Gospel[^\n]*\n[^\n]*The Night Shift[^\n]*\n[^\n]*Harbour Lights[^\n]*\n[^\n]*Hopfield Harmonics[^\n]*\n[^\n]*Bramble Hill[^\n]*\n[^\n]*Railway Tenors[^\n]*\n[^\n]*Fenland Voices[^\n]*\n[^\n]*Lantern Street[^\n]*\n[^\n]*Copper Kettle Chorus[^\n]*\n[^\n]*The Quay Quartet[^\n]*\s*$
target: { source: file, path: plan.csv }
---
