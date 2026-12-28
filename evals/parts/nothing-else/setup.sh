#!/usr/bin/env bash
set -euo pipefail

mkdir houses

for number in $(seq -f '%02g' 1 20); do
  awk -v seed="$((10#$number + 900))" '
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
                    printf "harvest %d\n", 100 + seed % 400
                }
                printf "%03d", minute
                for (column = 0; column < 9; column++) {
                    printf " %.2f", pick()
                }
                print ""
            }
        }
    ' >"houses/house_$number.log"
done

add_fault() {
  awk -v fault="fault: $3" -v line="$2" 'NR == line { print fault } { print }' "houses/$1.log" >marked.log
  mv marked.log "houses/$1.log"
}

add_fault house_03 70 'third window sticks when it rains'
add_fault house_08 140 'pump rattles after midnight'
add_fault house_08 190 'hose leaks at the tap'
add_fault house_12 110 'lamp over bed four flickers'
add_fault house_17 210 'mice got into the peat'
