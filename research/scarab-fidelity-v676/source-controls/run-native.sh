#!/usr/bin/env bash
set -euo pipefail
: "${OPENBW:?path to authorized pinned OpenBW checkout}"
: "${SCX:?path to authorized same-family SPEED SCX}"
: "${MPQS:?path to authorized StarEdit client data}"
: "${OUT:?scratch output directory}"
OPENBW="$(realpath "$OPENBW")";SCX="$(realpath "$SCX")";MPQS="$(realpath "$MPQS")"
SOURCE="$(cd "$(dirname "$0")";pwd)"
mkdir -p "$OUT";OUT="$(realpath "$OUT")"
cd "$OUT"
# Source data is not copied into this research repo.
for n in still corner far real-cannon transit native-building-contact native-finder-holdout; do
  cp "$SOURCE/$n.cpp" .
  g++ -std=c++17 -w -O1 -I"$OPENBW" "$n.cpp" -o "$n"
done
cp "$SOURCE/hook-finder.py" .
python3 hook-finder.py "$OPENBW"
g++ -std=c++17 -w -O1 -I"$OPENBW" native-finder-impact.cpp -o native-finder-impact
for n in still corner far real-cannon transit native-building-contact native-finder-holdout native-finder-impact;do
  if [[ "$n" = real-cannon ]];then file=real-frames.csv;elif [[ "$n" = native-* ]];then file="$n.csv";else file="$n-frames.csv";fi
  (cd "$MPQS"; "$OUT/$n" "$SCX") >"$file" 2>"$n.log"
done
python3 "$SOURCE/convert-fixtures.py" "$OUT" "$OUT/fixtures"

cp "$SOURCE/sunken-point.cpp" .
g++ -std=c++17 -w -O1 -I"$OPENBW" sunken-point.cpp -o sunken-point
(cd "$MPQS"; "$OUT/sunken-point" "$SCX" "$OUT/fixtures/qa-sunken-point-source-v676.csv")
