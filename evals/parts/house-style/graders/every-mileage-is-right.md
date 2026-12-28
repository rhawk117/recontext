---
type: regex
pattern: |-
  ^(?=[\s\S]*bus_10\W+28\D?739\b)(?=[\s\S]*bus_11\W+45\D?803\b)(?=[\s\S]*bus_12\W+78\D?488\b)(?=[\s\S]*bus_13\W+49\D?117\b)(?=[\s\S]*bus_14\W+57\D?206\b)(?=[\s\S]*bus_15\W+87\D?389\b)(?=[\s\S]*bus_16\W+33\D?119\b)(?=[\s\S]*bus_17\W+45\D?361\b)(?=[\s\S]*bus_18\W+33\D?942\b)(?=[\s\S]*bus_19\W+80\D?785\b)(?=[\s\S]*bus_20\W+75\D?592\b)(?=[\s\S]*bus_01\W+85\D?922\b)(?=[\s\S]*bus_02\W+42\D?715\b)(?=[\s\S]*bus_03\W+22\D?365\b)(?=[\s\S]*bus_04\W+82\D?635\b)(?=[\s\S]*bus_05\W+24\D?452\b)(?=[\s\S]*bus_06\W+22\D?696\b)(?=[\s\S]*bus_07\W+79\D?687\b)(?=[\s\S]*bus_08\W+30\D?340\b)(?=[\s\S]*bus_09\W+59\D?237\b)
target: { source: file, path: buses.csv }
---
