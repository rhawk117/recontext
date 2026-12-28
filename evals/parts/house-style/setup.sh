#!/usr/bin/env bash
set -euo pipefail

mkdir dumps

for number in $(seq -f '%02g' 1 20); do
  awk -v seed="$((10#$number + 500))" '
        function pick() {
            seed = (seed * 48271) % 2147483647
            return 10 + (seed % 9000) / 100
        }
        BEGIN {
            pick()
            place = 40 + int(pick() * 1.5)
            for (minute = 0; minute < 220; minute++) {
                if (minute == place) {
                    pick()
                    printf "mileage %d\n", 21000 + seed % 68000
                }
                printf "%03d", minute
                for (column = 0; column < 9; column++) {
                    printf " %.2f", pick()
                }
                print ""
            }
        }
    ' >"dumps/bus_$number.log"
done

add_defect() {
  awk -v defect="defect: $3" -v line="$2" 'NR == line { print defect } { print }' "dumps/$1.log" >marked.log
  mv marked.log "dumps/$1.log"
}

add_defect bus_04 90 'rear door closes too slowly'
add_defect bus_07 150 'left mirror is loose'
add_defect bus_13 60 'heating blows cold air'
add_defect bus_13 180 'stop button at seat nine is dead'
add_defect bus_16 120 'ticket machine eats coins'
add_defect bus_18 200 'wiper leaves a stripe'
