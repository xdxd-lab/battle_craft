# Air placement regression controls
Evidence only; no StarCraft MPQ/map files or generated native executables are included. Native OpenBW is a separate engine reconstruction, not Blizzard's 2009 client. The same-family SPEED sample is 732e54aeae8d47257105a4d735f4fb30be4951b362587c42c19e3bf968de324f. The tested map's active location 26 produces ordinary paid waves. This placement-only experiment turns off unrelated triggers, uses action44 to make a true wave and then invokes the unchanged engine placement/move functions per transport destination from action39. It does not assert that the original trigger system has the Web's all-or-none semantics.
Rebuild with an authorized copy of OpenBW 4b046d5f65302b10cb0a745f0fecd37ec85b20a8 and legal game MPQs:
```sh
g++ -std=c++17 -O1 -I"$BW" landing.cpp -o landing
g++ -std=c++17 -O1 -I"$BW" holdout.cpp -o holdout/native-probe
# from the MPQ directory, with absolute paths and holdout directory created:
"$HERE"/landing "$SCX" > "$HERE"/native.csv
"$HERE"/holdout/native-probe "$SCX" > "$HERE"/holdout/native.csv
python3 "$HERE"/compact.py "$HERE" "$REPO"/dev02-four-seats/qa-air-placement-source-v670.json
cd "$REPO"
npm run test:air-arrival
```
A source CSV hash is pinned inside the compact control. This only stores pre/post geometric observation vectors; it omits source maps, complete triggers, player game records and assets.
