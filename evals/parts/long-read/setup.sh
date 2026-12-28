#!/usr/bin/env bash
set -euo pipefail

mkdir gauges

for number in $(seq -f '%02g' 1 40); do
  awk -v seed="$((10#$number))" '
        function pick() {
            seed = (seed * 48271) % 2147483647
            return 10 + (seed % 9000) / 100
        }
        BEGIN {
            pick()
            place = 40 + int(pick() * 1.5)
            for (hour = 0; hour < 220; hour++) {
                if (hour == place) {
                    printf "final reading %.2f\n", pick()
                }
                printf "%03d", hour
                for (column = 0; column < 9; column++) {
                    printf " %.2f", pick()
                }
                print ""
            }
        }
    ' >"gauges/gauge_$number.log"
done
