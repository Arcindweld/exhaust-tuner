#!/bin/bash
# Order spectra of each Listen render against the owner's fixed-gain Outback recording (same Welch method on both sides).
# Usage: validation/listen/compare_outback.sh [variant]     (run outback_listen.js [variant] first)
cd "$(dirname "$0")/../.." || exit 1
v=${1:-base}; REC=validation/outback-2004/recordings/full_idle_revs.wav
for c in "idle_735 735 14 26 4" "hold_1980 1978 28.5 33.5 2" "hold_2585 2585 49 52.5 2" "hold_2955 2955 53 55 2" "hold_3550 3550 56.6 57.4 2"; do
  set -- $c
  python3 sound/order_compare.py "$REC" --rpm $2 --t0 $3 --t1 $4 --model-wav validation/listen/out/${v}_$1.wav --min-order $5 --max-order 12 \
    --json validation/listen/out/${v}_$1_compare.json > validation/listen/out/${v}_$1_compare.txt 2>&1
  printf "%-10s %s\n" "$1" "$(grep -i 'rms' validation/listen/out/${v}_$1_compare.txt | head -1)"
done
