# v6-71: hero Archon (#76), psionic shockwave #71

新對局格式 72；2009 同系 SPEED × OpenBW，非當年暴雪客戶端實跑。此版只處理破壞能震波的單位與建築判定。發布基準：5f9d800b9870cf93b2cb491a23e137cd85ecc9a8。

**Evidence scope.** Source: [OpenBW 4b046d5, splash](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L13756-L13823), [appear-at-target](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L14509-L14538), and [unit finder](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L15580-L15686). Same-family SPEED SCX SHA-256 732e54aeae8d47257105a4d735f4fb30be4951b362587c42c19e3bf968de324f; map triggers disabled to isolate one shot; legally provided unmodified game data. The SPEED UNIx byte section previously matched the archived 2009 extract but this is **not** a Blizzard client execution of the original 2009 archive.

The ordinary Archon is #68. This game buys **the hero #76** (Tassadar/Zeratul); its weapon #71 in SPEED deals 125 normal base damage. In the clean current production v6-68/F69 baseline 09389ad5, an effect aimed at a structure hit that structure only; an effect aimed at a unit never damaged structures. F72 corrects both paths for #71 only: determine a fixed integer-coordinate appearance point from the inner target bounds; check live unit, Pylon, fixed cannon and purchased turret rectangles at effect time. Own side means **same player/seat**; a different-seat ally is vulnerable. Preserve conversion safeguard and original impact delay; no change to acquisition, cadence, other weapons or F71 and earlier matches.

## Native controls and impact numbers

43 configurations (including 2 actual attack orders) × two deterministic seeds, 17 and 42. 41 configurations use the engine's real fire_weapon followed by normal bullet handling, not a formula approximation. All start with stationary, non-overlapping ground targets, primary already in reach; the area experiment anchors their positions, not their health. In native.csv: positive damage is before minus after, shields and hull are explicitly separate. Source instance shot numbers are not being used as an assertion of identical initial wind-up timing.

| Primary → bystander | Bystander original box gap | Native real effect | F69 | F72 |
|---|---:|---:|---:|---:|
| Photon → hostile/friendly-other-seat Marine |15|62.5 HP|0|62.5|
| Photon → hostile Marine |26|31.25 HP|0|31.25|
| Photon → hostile Marine |33|0|0|0|
| Photon → Wraith |0|125 HP|0|125|
| Marine → Photon |9|62.5 shield|0|62.5|
| Marine → Sunken (60 armor) |12 / 26|2.5 / 0.5 HP|0 / 0|2.5 / 0.5|
| Either direction, same-seat bystander |inside|0|0|0|

Source #71 radii are 3/15/30 native pixels (full/half/quarter), **after** the inner-bounds finder test. At an outer-box gap of exactly 30, a Photon to the left or above is outside the initial finder rectangle and takes 0; right and below receive 31.25. At 29 all four take 31.25, at 31 all receive 0. Not a symmetric center-distance circle. The second-stage distance uses the established integer length approximation.

Web: tested all 86 native points, then replicated 4 normal release→impact observations (2 configurations × 2 seeds) without injecting the web shot. Across 90 observations × four primary/bystander fields, F69 differs in 62 observations; F72 matches all **90/90**. On the actual-order cases the corrected shot centers also match ((−10,0) for Photon, (−4,0) for Marine); in the untouched baseline a primary tower used its center. These are isolated, unobstructed, non-miss, stationary fixtures; not blanket proof of first-release cadence, moving targets, terrain misses, or exact 2009 client parity.

Other F72 controls: all four shooter seats vs a real map Pylon as primary or collateral (eight), same-pass multi-kill and no double death, an old tower ID vs a relocated replacement, fixed impact surviving loss of target, invulnerable/conversion safeguards; F71 preserves old behavior. The widened recipients can change real fight outcomes and matches must be format-versioned.

## Reproduce

* Web: `node dev02-four-seats/qa-archon-splash-v671.mjs`; add `qa-extended-attack-cadence.mjs` (43 historical replay baselines), `qa-scarab-building-splash-v634.mjs`, `qa-speed-fixed-defense-v33.mjs`, `qa-v647-trio-calibration.mjs`, `qa-special-powers-v16.mjs`.
* Native: compile `archon.cpp` with `c++ -std=c++17 -O0 -I/path/to/pinned/openbw archon.cpp -o archon`. From your own MPQ data directory, run `/path/to/archon /path/to/speed.scx < /path/to/fixtures.in > native.csv`. No third-party game data are distributed.
* Optional paired web CSV runner: from this folder set `BC_MODULES` to the absolute folder containing the target version's sim.mjs and run `BC_VERSION=69 node web.mjs` or `BC_VERSION=72 node web.mjs` as appropriate. Native-point records compare only damage with locked origin, live-web records also validate origin. Do not mix fixed-source and wall-clock frame units.

## 正式重基驗收（2026-12-24，台灣時間）

以 v6-70 正式提交 `5f9d800b9870cf93b2cb491a23e137cd85ecc9a8` 重建格式 72；`npm ci --offline`、`npm run build`、`npm test`、`test:v671`、`test:v670`、`test:defeat-residual`、`test:combat`、`test:scarab`、`test:defense`、`test:clock`、`test:field`、`test:v650` 皆 exit 0。`qa-extended-attack-cadence.mjs` 85 相位／17 配對、43 份既有重播基準通過。格式 70/71 × 種子 17/42 的四個全電腦控制，每場 1,200 步，總 4,800 步、10,698 個事件，逐步完整狀態和事件與正式 v6-70 相等。v669/v670 verifier 與 v670 HTML 位元不變。實際雲端 Linux Chromium 158 / ANGLE SwiftShader，正式頁同一產物，先匯入舊格式 71 暖快取，再驗證格式 72；南席直式、北席橫式各 960 步、購兵與新舊重播匯入及錯誤 JSON 拒絕通過。這不是 Mac／手機實機驗收；公開站部署另核對。沒有將其他尚未定案的研究候選納入。
