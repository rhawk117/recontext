---
type: regex
pattern: |-
  ^choir;first;second\r?\nHarbour Lights;[^\n"]*\nOld Mill Singers;[^\n"]*\nFenland Voices;[^\n"]*\nLow Notes;[^\n"]*\nMarsh Street Choir;[^\n"]*\nTin Whistle Juniors;[^\n"]*\nBramble Hill;[^\n"]*\nThe Quay Quartet;[^\n"]*\nEvensong Eleven;[^\n"]*\nNorthgate Gospel;[^\n"]*\nCopper Kettle Chorus;[^\n"]*\nSt Brannoc Choir;[^\n"]*\nRailway Tenors;[^\n"]*\nWillow Lane Ladies;[^\n"]*\nThe Night Shift;[^\n"]*\nLantern Street;[^\n"]*\nSeven Bridges;[^\n"]*\nHopfield Harmonics;[^\n"]*\s*$
target: { source: file, path: songs.csv }
---
