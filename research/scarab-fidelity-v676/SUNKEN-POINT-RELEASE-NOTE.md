## 沉沒殖體（Sunken，#146／武器 #53）落點校準｜獨立候選 F77

基準：v6-75 正式對局格式76，main `5040f2ece5fd58ef53b151f74f73a1a779d2856f`。固定 OpenBW `4b046d5f65302b10cb0a745f0fecd37ec85b20a8`；同系 SPEED SCX SHA-256 `732e54aeae8d47257105a4d735f4fb30be4951b362587c42c19e3bf968de324f`（不是暴雪 2009 原客戶端、也非再次取得原附件；以下使用合法本地來源，觸發器關閉）。

- #53 是 `bullet_type_appear_at_target_unit`，非向目標飛行的追蹤彈。其原生 `fire_weapon` 調用 `get_bullet_appear_at_target_pos`，先取內框並向內縮四分之一，再從內框中心沿射手方位剪裁。這與網頁舊 `targetPoint()` 的矩形直接 clamp 不同。直接沿用同一專案已經過驗證的 `sourceAtTargetPoint()` 即可修正。
- 本次實際建彈 640 個幾何控制（10 種地面兵 × 8 水平／斜向方位 × 4 距離 × 2 種子）。原生建彈位置 640/640 與該既有函式一致；舊網頁有 632/640 不同，最大差約 8.49 原圖像素。全部測例為無 miss flag，不能由此聲稱原引擎不存在罕見 miss。
- 在另一組實際引擎自然攻擊記錄中，707 個 true #53 建彈→傷害時點全部保持同一落點、且恰為 +5 native frame；704 個保有原靶引用，另外 3 個索引變空（原靶不在場），未改為旁邊其他目標。此數據確認這是固定落點及單一目標，不是旁傷；只修正波刺顯示及紀錄中的 x/z。原有 5 幀命中延遲、目標 ID、命中傷害及扣血規則、武器冷卻、塔索敵與碰撞框完全不改。
- 本輪新網頁實測 640 組真 `fireTowers()`：建彈和命中事件座標均對齊，舊格式直接比較完整狀態及事件 640/640 相等；新舊目標 ID、發射／命中時點（5 幀）、身體／護盾扣血一致。另 80 組完整 `S.step()` 真發射／傷害事件全部核對。F72–F76 兩種子四席 7200 步、9862 事件完整相等。
- 未合併仍研究的全域 RNG、塔起手與連發、候選先後及威脅優先、孢子初始朝向等。#53 的罕見原生 miss 及隱藏／無敵旗標研究另案，不以此落點校準推論全部機制已還原。

[OpenBW 實際定點函式和建彈](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L14508-L14538) · [原生普通單靶命中](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L14086-L14100)。

可重跑：`node dev02-four-seats/qa-sunken-point-v676.mjs`。可選環境變數 `BC_BASELINE_MODULES=/path/to/official-F76/dev02-four-seats` 啟用歷史完整比對。來源用合法自備 MPQ、同系地圖及所標 source revision 編譯 `sunken-point.cpp`（不含來源資產），輸出原始數值 `qa-sunken-point-source-v676.csv`；既有源碼本身不進倉庫。真實命中控制表 `sunken-impact-confirmation.csv` 記錄 projectile birth/impact frame、位置及目標角色。未用本機手機或 Blizzard 原始客戶端驗證。
