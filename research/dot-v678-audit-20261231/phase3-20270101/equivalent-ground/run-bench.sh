#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
NODE="${BC_NODE:-$PWD/runtime/node_modules/node/bin/node}"
v=(stockA stockB block32 scalar early scalarEarly)
# Fixed 6 cyclic rotations (all positions once), A/A same source, three density contexts.
for fixture in legal900 mixedLegal1200 extreme1500; do
 for round in {0..5}; do
  for ((j=0;j<6;j++)); do
   i=$(((j+round)%6))
   taskset -c "${BC_CPU:-6}" "$NODE" new_ground/bench.mjs "${v[i]}" "$fixture" "$round"
  done
 done
done
