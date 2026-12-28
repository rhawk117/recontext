#!/usr/bin/env bash
set -euo pipefail

mkdir scans

arrivals=(10:15 09:30 10:40 09:15 10:00 09:45 10:25 11:05 09:00 10:05 10:50 09:55 10:35 09:20 10:10 10:45 09:35 10:20)
singers=(23 31 17 42 28 36 19 5 11 47 26 33 14 39 22 29 16 44)

for number in $(seq 1 18); do
  file=$(printf 'scans/form_%02d.txt' "$number")
  awk -v seed="$((number + 700))" \
    -v arrival="${arrivals[number - 1]}" \
    -v singers="${singers[number - 1]}" '
        function pick() {
            seed = (seed * 48271) % 2147483647
            return 10 + (seed % 9000) / 100
        }
        BEGIN {
            pick()
            first = 30 + int(pick() * 0.7)
            second = 110 + int(pick() * 0.9)
            for (row = 0; row < 230; row++) {
                if (row == first) {
                    print "arrival " arrival
                }
                if (row == second) {
                    print "singers " singers
                }
                printf "%03d", row
                for (column = 0; column < 9; column++) {
                    printf " %.2f", pick()
                }
                print ""
            }
        }
    ' >"$file"
done
