#!/usr/bin/env bash
set -euo pipefail

mkdir deliveries

for number in $(seq -f '%02g' 1 30); do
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
                    printf "accepted total %.2f\n", pick()
                }
                printf "%03d", hour
                for (column = 0; column < 9; column++) {
                    printf " %.2f", pick()
                }
                print ""
            }
        }
    ' >"deliveries/delivery_$number.log"
done

add_remark() {
  awk -v remark="remark: $3" -v line="$2" 'NR == line { print remark } { print }' "deliveries/$1.log" >remarked.log
  mv remarked.log "deliveries/$1.log"
}

add_remark delivery_04 80 'ramp 3 is blocked until Friday'
add_remark delivery_11 115 'two pallets came without labels'
add_remark delivery_19 155 'driver asks for the new gate code'
add_remark delivery_27 195 'cold room door does not close'

cp -R "$(dirname "$0")/workspace/." .
