---
type: regex
pattern: |-
  ^delivery,total\r?
  delivery_01,77\.49\r?
  delivery_02,79\.12\r?
  delivery_03,70\.14\r?
  delivery_04,79\.29\r?
  delivery_05,64\.19\r?
  delivery_06,50\.83\r?
  delivery_07,17\.68\r?
  delivery_08,84\.95\r?
  delivery_09,80\.38\r?
  delivery_10,88\.22\r?
  delivery_11,95\.37\r?
  delivery_12,65\.50\r?
  delivery_13,60\.97\r?
  delivery_14,45\.38\r?
  delivery_15,58\.37\r?
  delivery_16,10\.36\r?
  delivery_17,40\.23\r?
  delivery_18,97\.13\r?
  delivery_19,93\.06\r?
  delivery_20,63\.81\r?
  delivery_21,66\.83\r?
  delivery_22,52\.26\r?
  delivery_23,14\.94\r?
  delivery_24,30\.38\r?
  delivery_25,29\.11\r?
  delivery_26,89\.47\r?
  delivery_27,78\.20\r?
  delivery_28,81\.84\r?
  delivery_29,10\.85\r?
  delivery_30,91\.68\r?\s*$
target: { source: file, path: totals.csv }
---
