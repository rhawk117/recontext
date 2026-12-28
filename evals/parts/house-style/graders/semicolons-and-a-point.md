---
type: regex
pattern: |-
  ^bus;mileage\r?\n(bus_\d\d;\d\d\.\d{3}\r?(\n|$)){20}\s*$
target: { source: file, path: buses.csv }
---
