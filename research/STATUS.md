# BaattleCraft 現況與後續交接

## v6-74 已付款部隊保留待發（2026-12-24，台灣時間）

[玩家入口](../dev02-four-seats/battle_craft-v6-74.html)，格式75。**使用者於19:20台灣時間明確決定公平性例外：不讓玩家因傳送區擁擠而少收到已付款的兵。** 來源區局部建立失敗的缺額是原作待確認紀錄，不移植成網頁吞兵；目的端空位不足可分批入場，整隊ID保留、不重扣。空地維持現行普通購兵節奏，掠奪者依原有補彈節拍；前者是這輪工程範圍，不是永久否定原圖時序。舊格式不變。[方案、來源證據與驗證](lossless-deployment-v674/README.md)。

## v6-73 三種加購砲塔各限一次（2026-12-24，台灣時間）

[玩家入口](../dev02-four-seats/battle_craft-v6-73.html)。格式 74，各席光砲、孢子菌落、地下菌落各限購一次，共用一個加購位置。換塔或毀塔不重置資格。格式 73 以前仍按當時的規則可再購。[來源、測試及限制](tower-once-v673/README.md)。

## v6-72 女武神彈體門檻（2026-12-24，台灣時間）

[玩家入口](../dev02-four-seats/battle_craft-v6-72.html)，新對局格式73：依使用者明確指示取消 v6-4 當時未移植 80 活躍彈體門檻的取捨。只有新女武神火箭受共享計數限制，逐枚判斷，保留已出膛及其他武器。未出膛排程、旁傷、索敵仍分案。[來源、範圍及驗證](halo-cap-v672/README.md)。格式72及更早維持原規則。

## v6-71 破壞能震波與建築（2026-12-24，台灣時間）

[玩家入口](../dev02-four-seats/battle_craft-v6-71.html)。新對局格式 72 使英雄破壞能的靜止震波依實際爆點結算單位和建築，保留己席免傷、其他友席可受傷，沒有增大射程或修改出手節奏。[原生對照、邊界及驗證](archon-v671/README.md)。格式 71 和更早重播維持原判定。

## v6-70 三項原圖校準（2026-12-24，台灣時間）

[玩家入口](../dev02-four-seats/battle_craft-v6-70.html)，新對局格式71：八種空軍落位框幾何、戰巡對空 #24 普通傷害、加購砲塔的地面碰撞。保留全批購入、敗席殘兵及格式70以前規則；其他研究未合併。[來源、差異與驗證](BC-V6-70-SOURCE-FIDELITY.md)。

## v6-69 失守席殘兵（2026-12-24，台灣時間）

[玩家入口](../dev02-four-seats/battle_craft-v6-69.html)：新對局格式 70。失守席的場上部隊不再重新索敵及新開火；若有失守前已接受的行進點，保留至抵達，不另選新點。保留可被選中、受傷及地面碰撞，已發動的攻擊繼續結算。已付款但未入場的掠奪者仍沿舊版流程撤下，不重扣礦。[依據、邊界、驗證](BC-V6-69-DEFEAT-RESIDUAL.md)；暫不加入其他尚未確認的研究候選。

## v6-68 掠奪者行軍姿態（2026-12-23，台灣時間）

[玩家入口](../dev02-four-seats/battle_craft-v6-68.html)只改戰場繪圖，維持重播格式 69。近景的標準與高畫質均呈現背甲傳動；直式全景不啟動。[驗證和效能對照](BC-V6-68-WARBRINGER-GAIT.md)。

## v6-67 聖甲蟲近身接觸（2026-12-23，台灣時間）

[玩家入口](../dev02-four-seats/battle_craft-v6-67.html)將近身接觸檢查與第一步位移拆開。新對局格式 69；格式 68 以前維持舊行為。此版不改地面避讓或聖甲蟲尋路。[對照、限制與驗證](BC-V6-67-SCARAB-CONTACT.md)。

## v6-66 掠奪者聖甲蟲（2026-12-22，台灣時間）

[玩家入口](../dev02-four-seats/battle_craft-v6-66.html)依 2009 SPEED 區分購買、補滿後進場、引擎手動製彈及發射後指令。新對局格式 68；格式 67 與舊重播原規則保留。[證據、未解項目與驗收紀錄](BC-V6-66-WARBRINGER.md)。

## 平行索敵研究對照（2026-12-19，台灣時間；當日正式版為 v6-64）

第 1 項分別以 v6-61 與 v6-64 為基準，對比原版、數值打包單執行緒、2／4 個常駐 Worker；加測 900 隻和可用 CPU 受限。已發布[獨立瀏覽器對照](../dev02-four-seats/parallel-lab/index.html)與[步時、2× 欠步及重跑資料](BC-PARALLEL-TARGET-20261219.md)。正式入口仍同步運作、規則／重播格式 **67** 不變，未合併未定案的距離查表或變更選敵。

## v6-64 索敵距離初篩（2026-12-19，台灣時間）

[玩家入口 v6-64](../dev02-four-seats/battle_craft-v6-64.html)先沿兩軸排除確定超距的候選；沒有採用查表候選。選敵順位、鎖定、武器射程、時鐘及模擬／重播格式 **67** 不變。[效能與驗收圖表](BC-V6-64-ACQUISITION-SCREEN.md)。

## v6-63 空間索引效能（2026-12-19，台灣時間）

[玩家入口 v6-63](../dev02-four-seats/battle_craft-v6-63.html)只替換地面碰撞格的常規範圍鍵型別。空軍分組候選未採用；格線、碰撞、索敵、時鐘與模擬／重播格式 **67** 維持原樣。[分案效能與驗收圖表](BC-V6-63-SPATIAL-KEYS.md)。

## v6-62 戰鬥索引效能（2026-12-19，台灣時間）

[玩家入口 v6-62](../dev02-four-seats/battle_craft-v6-62.html)減少重複建立單位 ID 索引、重複整理索敵資料。既有選敵、傷害順序、對局時鐘及模擬／重播格式 **67** 不變。比較方法、結果及限制見[效能驗收](BC-V6-62-COMBAT-INDEX.md)。舊入口保留。

## v6-61 維護版（2026-12-19，台灣時間）

[玩家入口 v6-61](../dev02-four-seats/battle_craft-v6-61.html)為已合併的對局匯入驗證、模擬程式整理與測試修正獨立進版；保留 [v6-60](../dev02-four-seats/battle_craft-v6-60.html) 舊入口，模擬／重播格式仍為 **67**。未改玩法或納入未定案的效能候選；[#76](https://github.com/xdxd-lab/battle_craft/issues/76) 仍為已知限制。首跑結果、補驗與效能對照見[接棒驗收紀錄](BC-DOT-HANDOFF-20261219.md)。

## Dot 接手摘要（2026-12-18，台北時間；歷史基準）

交接基準為 `main` 的 `59dbd1d`，玩家版 [v6-60](../dev02-four-seats/battle_craft-v6-60.html)，模擬／重播格式 **67**。先核對 [README](../README.md) 和目前提交。重播匯入驗證與模擬簡化均已合併，傳輸層仍暫緩。

### 主線已有的變更

| 變更 | 接手時要注意的事 |
| --- | --- |
| [PR #75](https://github.com/xdxd-lab/battle_craft/pull/75) · `9519983` | 整理建置說明、四席購兵區幾何與 HUD。新增 [visibleShopEvents](../dev02-four-seats/visibility.mjs) 與測試。友方保留進入、離開、等待及購買事件，敵方只見購買結果，不含餘額與花費。 |
| [PR #77](https://github.com/xdxd-lab/battle_craft/pull/77) · `5148702` → [PR #78](https://github.com/xdxd-lab/battle_craft/pull/78) · `b48b8e4` | #77 曾換成 Node 26 的模擬 9–16 雜湊。#78 確認原值在 Node 20.18.0 吻合，還原原值並加入 [.nvmrc](../.nvmrc)。見 [#76 更正](https://github.com/xdxd-lab/battle_craft/issues/76#issuecomment-7785553154)。 |
| [PR #79](https://github.com/xdxd-lab/battle_craft/pull/79) · `5f4af9d` | 分開跑瀏覽器 UI 與跨端嚴格比對。後者保留 v6-0（模擬 8）的 25 筆檢查點，另加 v6-60 南席終局。 |
| [PR #80](https://github.com/xdxd-lab/battle_craft/pull/80) · `7d38cc4` | 補齊研究文件、[原型經驗](PROTOTYPE-LESSONS.md)與本頁交接資訊。 |
| [PR #81](https://github.com/xdxd-lab/battle_craft/pull/81) · `2d844ba` | 加入 [verifyRecord(json)](../dev02-four-seats/verify-record.mjs) 與[匯入介面](../dev02-four-seats/record-ui.mjs)。驗證在本機執行，沒有傳輸層。 |
| [PR #82](https://github.com/xdxd-lab/battle_craft/pull/82) · `96412e5` | 簡化範圍傷害、守軍撤退、版本選擇、席位介面與 `stepRoster`。模擬行為與歷史雜湊維持一致。[qa-roster-order](../dev02-four-seats/qa-roster-order.mjs) 鎖定模擬 3、8、17、67 的狀態與事件順序。 |
| [PR #83](https://github.com/xdxd-lab/battle_craft/pull/83) · `59dbd1d` | 只改[九信標測試](../dev02-four-seats/qa-browser.mjs)。667×375 東席的 HUD ResizeObserver 曾在取座標與點擊之間改變投影。現在先等兩輪版面通知再執行 `__step(1, 0)`，保留真實點擊與原斷言。 |

### Dot 首跑對照（待驗）

在乾淨副本的儲存庫根目錄使用 **Node.js 20.18.0**。已載入 nvm 時可用 `nvm install && nvm use`。每個新 shell 都要重新確認版本與旗標。記錄完整提交、OS、架構、Node、V8、npm、Python、Chrome 版本、繪圖後端和每項退出碼。必要時以 `CHROME` 指定執行檔。沒有 Chrome 時將兩項瀏覽器測試標為未驗。

```sh
git rev-parse HEAD
node -p '[process.version, process.versions.v8, process.platform, process.arch]'
test "$(node -v)" = v20.18.0 || exit 1
npm -v
python3 --version
export NODE_OPTIONS="--experimental-detect-module --experimental-websocket"
```

在同一 shell 逐項執行，執行後立即用 `echo $?` 記下退出碼。若安裝或建置失敗，先排除環境問題。

| 命令 | 預期退出碼 | 核對重點 |
| --- | ---: | --- |
| `npm ci` | 0 | 依鎖檔安裝依賴 |
| `npm run build` | 0 | 重建各版本頁面 |
| `npm test` | 0 | 含 `qa-verify-record.mjs` 與 `qa-roster-order.mjs` |
| `npm run test:defense` | 0 | 含模擬 1–16 歷史雜湊 |
| `node dev02-four-seats/qa-extended-attack-cadence.mjs --json` | 0 | 43 筆歷史重播 |
| `npm run test:browser` | 0 | 本機 Chrome 159.0.8154.59、Metal 連續三輪通過 |
| `npm run test:browser:replay` | 1 | #76 已知差異。保留完整輸出，核對下表 |

跨端測試共 26 行。以錯誤訊息的 **1 起算**編號核對，摘要差異在第 1、6、7、21、23、24、25、26 筆，事件數差異在第 1、6、7、23、24、26 筆，共 8 筆摘要與 6 筆事件數不符。表格索引從 0 起算。逐行比對所有欄位，若不同，先確認版本、旗標與 Chrome 啟動情況，再記錄第一處差異。保留嚴格斷言及歷史雜湊。

<details>
<summary>本機 26 行參照值（#83 驗收，與 #79 一致）</summary>

```text
│ (index) │ version │ seed     │ ticks │ commands │ Node       │ Chrome     │ NodeEvents │ ChromeEvents │
│ 0       │ 67      │ 20261126 │ 8133  │ 5        │ '716bfee0' │ 'ac745340' │ 2964       │ 3040         │
│ 1       │ 8       │ 7        │ 335   │ 12       │ 'e2690e22' │ 'e2690e22' │ 90         │ 90           │
│ 2       │ 8       │ 7        │ 335   │ 12       │ '0b95e7a7' │ '0b95e7a7' │ 89         │ 89           │
│ 3       │ 8       │ 7        │ 335   │ 12       │ 'f77b8c1d' │ 'f77b8c1d' │ 93         │ 93           │
│ 4       │ 8       │ 7        │ 335   │ 12       │ '2c4b369b' │ '2c4b369b' │ 94         │ 94           │
│ 5       │ 8       │ 20261126 │ 6074  │ 31       │ 'a9b37e96' │ '92c7902c' │ 2229       │ 2226         │
│ 6       │ 8       │ 3        │ 8446  │ 0        │ 'd1bd0363' │ '3c5aa490' │ 3093       │ 3144         │
│ 7       │ 8       │ 7        │ 252   │ 0        │ '0af7bc33' │ '0af7bc33' │ 42         │ 42           │
│ 8       │ 8       │ 7        │ 252   │ 0        │ '604b6574' │ '604b6574' │ 51         │ 51           │
│ 9       │ 8       │ 7        │ 252   │ 0        │ '40325214' │ '40325214' │ 45         │ 45           │
│ 10      │ 8       │ 7        │ 252   │ 0        │ '97336918' │ '97336918' │ 52         │ 52           │
│ 11      │ 8       │ 7        │ 252   │ 0        │ '0af7bc33' │ '0af7bc33' │ 42         │ 42           │
│ 12      │ 8       │ 7        │ 252   │ 0        │ '604b6574' │ '604b6574' │ 51         │ 51           │
│ 13      │ 8       │ 7        │ 252   │ 0        │ '40325214' │ '40325214' │ 45         │ 45           │
│ 14      │ 8       │ 7        │ 252   │ 0        │ '97336918' │ '97336918' │ 52         │ 52           │
│ 15      │ 8       │ 7        │ 252   │ 0        │ '0af7bc33' │ '0af7bc33' │ 42         │ 42           │
│ 16      │ 8       │ 7        │ 252   │ 0        │ '604b6574' │ '604b6574' │ 51         │ 51           │
│ 17      │ 8       │ 7        │ 252   │ 0        │ '40325214' │ '40325214' │ 45         │ 45           │
│ 18      │ 8       │ 7        │ 252   │ 0        │ '97336918' │ '97336918' │ 52         │ 52           │
│ 19      │ 8       │ 7        │ 84    │ 5        │ 'ce6dc948' │ 'ce6dc948' │ 12         │ 12           │
│ 20      │ 8       │ 7        │ 1304  │ 1        │ '6b3b4cc7' │ '6d939650' │ 392        │ 392          │
│ 21      │ 8       │ 7        │ 78    │ 2        │ 'a2814bde' │ 'a2814bde' │ 7          │ 7            │
│ 22      │ 8       │ 11       │ 11327 │ 0        │ 'f3dc94bc' │ 'a65409ab' │ 4085       │ 4079         │
│ 23      │ 8       │ 11       │ 11327 │ 0        │ 'f3dc94bc' │ 'a65409ab' │ 4085       │ 4079         │
│ 24      │ 8       │ 5        │ 4186  │ 0        │ '49bac09a' │ '46851e6d' │ 1232       │ 1232         │
│ 25      │ 8       │ 11       │ 11327 │ 0        │ 'f3dc94bc' │ 'a65409ab' │ 4085       │ 4079         │
```

</details>

### [Issue #76](https://github.com/xdxd-lab/battle_craft/issues/76) 仍開啟，列為[已知限制](https://github.com/xdxd-lab/battle_craft/issues/76#issuecomment-7811979035)

[T22 實驗](https://github.com/xdxd-lab/battle_craft/issues/76#issuecomment-7812246188)使用模擬 67、種子 20261126、南席五筆購兵指令。第 115 步首次出現步末狀態差異。南席 12 號陸戰隊移動時，兩端的 `Math.atan2` 結果相差 1 ULP。只替換該次結果，當步狀態與事件即一致。全局改用 Chrome 的 `sin`、`cos`、`atan2` 回傳值，Node 重算的完整終局狀態與事件也吻合。

| 同一局 | 步數 | 結果 | 摘要 | 事件數 |
| --- | ---: | --- | --- | ---: |
| Chrome | 8133 | 甲隊勝 | `ac745340` | 3040 |
| Node，按原紀錄步數 | 8133 | 尚未結束，東席核心仍有 9999 HP | `716bfee0` | 2964 |
| Node，跑到自身終局 | 8550 | 甲隊勝 | `43640edb` | 3108 |

Node 晚 417 步（13.9 秒）結束。死亡、購買、存活兵力與經濟都不同。這一局勝方相同，不能推論其他場次也相同。

### 重播匯入與未驗項目

工程模式可下載 JSON，選席或結算畫面可匯入。Worker 檢查格式、版本、種子、席位及指令，以 `replay` 重算步數和摘要。可取消，上限 4 MiB、54,000 步。Chrome 已驗證上例完整紀錄可匯入，摘要吻合不能證明檔案來源。另可執行 `node dev02-four-seats/qa-record-ui.mjs` 檢查匯出、匯入與錯誤提示。**未驗**項目包括 OS 原生選檔視窗、實體手機、Safari、Firefox 與 Dot 首跑。

### [Issue #1–#5](https://github.com/xdxd-lab/battle_craft/issues) 現況

2026-12-18 核對 GitHub，五項皆開啟。下列進度已納入開單後的實作與研究。

| 議題 | 已有證據與下一步 |
| --- | --- |
| [#1 四人 2v2](https://github.com/xdxd-lab/battle_craft/issues/1) | 已有[四席原型](DEV01-DEV02-SLICE.md)、單人加三電腦與完整勝負流程。仍需核對四人配置、合作節奏及真人試玩驗收。 |
| [#2 一致判定與重播](https://github.com/xdxd-lab/battle_craft/issues/2) | 主線已有固定步模擬、匯出、匯入及本機驗證。兩端及四端的同時操作、重送、延遲與重連仍未驗。 |
| [#3 戰爭迷霧](https://github.com/xdxd-lab/battle_craft/issues/3) | #75 完成購兵事件過濾與測試，尚未接入事件顯示或傳輸。需從兩隊畫面檢查意圖遮蔽、殘留資訊與購買結果。 |
| [#4 裝置效能](https://github.com/xdxd-lab/battle_craft/issues/4) | 已有畫質切換與桌面畫面對照。待選定目標裝置與兵量，量測幀時間、繪製呼叫、材質成本、載入時間與可讀性。 |
| [#5 SPEED 原附件](https://github.com/xdxd-lab/battle_craft/issues/5) | 已取得並解包 [2009 年論壇附件](BC-SPEED-2009-SOURCE-NOTES.md)。[校驗表](battle_craft-scx-checksums.csv)中原附件 SCX 的 SHA-256 與 10 個 SPEED 鏡像均不同。引用時區分原附件與 2tzpVkp9 鏡像，按樣本核對 Trigger 差異。 |

[兵種表](../dev02-four-seats/roster.mjs)自模擬版本 6 起已包含刺蛇、破壞能、死靈式戰機，格式 67 沿用，接手時不必重複實作。

**本機研究資料**　`research/local-source/` 未隨儲存庫分發。需要 SCX、CHK 或完整 Trigger 匯出時，依[研究報告](battle_craft-research.md)的公開來源、[樣本雜湊](battle_craft-scx-checksums.csv)與 scmJS 指令重建可公開取得的資料。

**暫緩項目**　傳輸層等到要做真人同房或跨裝置同步時，再決定判定端、訊息可見性與重送策略。T10 的跨引擎數值統一方案也暫緩。若要承諾不同瀏覽器只靠指令精確重播、以跨端摘要裁決或採鎖步聯機，須在推出前重評。若只由固定環境判定、客戶端接收狀態或快照，可先沿用 Node 驗收約定。

## 2026-12-18 交接補註（台北時間）

[2026-11-26 的本機交接紀錄](archive/local-workspace-20261128/research/STATUS.md)補足了下列歷史進度。

- **DEV08 顯示設定**。下文「切換待實作」已過時。四席離線版已可分別切換血條和事件紀錄。現行 [main.js](../dev02-four-seats/main.js) 仍有兩個獨立開關，初始值皆為開啟。一般模式右欄顯示單位介紹，查看戰況紀錄需進入工程模式。
- **DEV05 畫質比較**。早期地表試作在同一桌面鏡頭下，標準與高解析的觀感接近，但兩者都少了場外亮點。後續高細節版把星點獨立成層。比較舊截圖時，需分開看貼圖解析度與星點圖層，也要記錄實際畫布尺寸。當時高畫質的 1600×900 CSS 畫面使用 2400×1350 畫布，這次未重測裝置效能。
- **DEV06 原圖對照**。非 SPEED 的 [FastBlack v2.91f 兵種設定與八個購兵例](archive/local-workspace-20261128/research/BATTLECRAFT-FASTBLACK-V291F-ROSTER.md)附有 [UNIx 單位表](archive/local-workspace-20261128/research/battle_craft-fastblack-v2.91f-unit-settings.csv)。228 個單位 ID 中有 84 個由地圖覆寫。`engine_default` 列的空白欄位代表未擷取引擎預設值，不能當成零。

---

## 2026-11-28 歷史交接快照

當時的四席版為 **v5-9**（重播格式 7），後續從 **v6-0** 開發。以下「目前」「待實作」指當時狀態。另見 2026-12-09（台灣時間）的 [v6-59 改版紀錄](BC-V6-59-SPENDING-TEXT.md)。

### 目標與已確認的操作方向

- 目標玩法是小房間四人 2v2，四個方向的部隊沿十字路線進軍，在交會處作戰，通常繼續前往對側。1v1 只使用其中一條路線，是目前單機原型的簡化情境。
- 購兵信標設在作戰區之外。隊友可看到彼此走向哪個信標並預判購兵意圖；敵方應受戰爭迷霧限制。角色踩上信標且金幣足夠時立即購買，站著等金幣補足會自動購買，持續站著則在下一次金幣足夠時再次購買。v5 用至少 0.5 秒的購買間隔作原型節流。
- 金幣、購兵、出兵、碰撞、傷害與勝負需要一致判定。純裝飾視效可在各裝置本地呈現。同步架構尚未選定。
- 美術方向是原創的半寫實／寫實工業科幻 3D 戰場，清楚呈現敵我、兵種、十字路線與場外信標。現有模型與橫幅是試作與概念資料，不代表正式美術定稿。

### 已交付與可核對的成果

| 項目 | 目前內容 |
| --- | --- |
| 可玩原型 | [v5-9 四席人機版](../dev02-four-seats/battle_craft-dev02.html) 有九兵種及模擬格式 7；[v5](../v5/battle_craft-v5.html) 與其他舊版保留作回歸對照。 |
| v5 規則 | 站在信標上可等待金幣並重複自動購兵，保留血條、對局時間戳記及按陣營／嚴重程度分色的事件紀錄。[版本說明](../v5/README.md) |
| 3D 試作 | v3 納入 3D Garden 樹與木桶，v4／v5 納入寫實燈具和傾斜科幻戰場；[模型來源與授權](../assets/3dgarden/README.md)。 |
| 原作研究 | 11 個取得的 SCX 樣本之雜湊與主要 Trigger 判讀、SC2 重製版改版紀錄、外部素材資源及來源差異。[研究報告](battle_craft-research.md) |
| 可重建來源 | v3～v5 的腳本、模板、模型及固定依賴已入庫；根目錄提供 `npm ci`、`npm run build`、`npm test`。 |
| 專案橫幅 | [2172 × 724 原創概念圖](../assets/branding/baattlecraft-banner.png)，用於 GitHub README。 |

### 開放議題與下一步

#### DEV01 與 DEV02 本機交付

- 四席原型的程式基準為 `b848743`。支援選任一席，由三席電腦補位，沿兩軸購兵推進、接敵、改派及判定終局。下載 HTML 後可用支援 WebGL 的瀏覽器離線遊玩。[四席離線版](../dev02-four-seats/battle_craft-dev02.html) · [DEV01 與 DEV02](DEV01-DEV02-SLICE.md)
- t2p 回報 v5 瀏覽器 9 案例、四席模擬 12 案例與瀏覽器 5 案例通過，瀏覽器與 Node 結果一致。全電腦 1,000 局各有終局，局長中位數約 6 分 7 秒。
- 後續覆核發現，方向鍵與暫停發生在同一步之前時，恢復後會延續待處理的方向指令。DEV 已修正，並用 Chrome 對四席各測按鈕、空白鍵與失焦暫停，核對恢復後位置、扣款、重播與按鍵再啟動。離線 HTML 的 SHA-256 為 `30ab30b9836df891e0b0c84900726fabb2877437bcf050b7563dfb45b0e7ffc4`。
- 西席採用冷紫作為四席試玩基準，保留席號與徽記輔助辨識。綠色弱模擬主要靠明度辨識，藍色弱模擬下與地面對比較低，留待視覺驗證。核心 120 HP、開局第 8 分鐘開始過載，沿用為本輪測試值，後續可隨兵種、經濟與對局節奏調整。
- QA1 每席以相同的 30 個種子各跑一次零輸入對局，共 120 局，其他三席由電腦控制。玩家核心失守的各席中位數為 47～48 秒；整隊敗北的各席中位數為 72～73 秒，全批範圍約 50～92 秒。時間為模擬時間，結果適用於現行電腦策略。零電腦、零輸入的另一次測試確認 8:00 觸發過載、8:02 首次扣血、12:00 平手。首次遊玩的準備時間偏短，列入 DEV07 新手試玩。
- 觸控、失焦、其他瀏覽器及實機效能待驗。四席目前以固定步模擬與逐席事件記錄支援重播，連線、正式迷霧及 WebGL 備援仍待開發。
- 可從這個可玩基準接續兵種外觀、背景和原創命名。原作兵種資料見 [SC1 兵種與介面字詞](BATTLECRAFT-UNIT-REFERENCE.md)。

目前的實作與研究工作已建立 [GitHub Issues](https://github.com/xdxd-lab/battle_craft/issues)，供接手者追蹤。以下條目仍包含需要使用者確認的設計決策。

- **DEV02｜四席驗收。** 離線原型已交付。實際四人同房玩法、操作節奏與隊內合作仍待驗證。[GitHub #1](https://github.com/xdxd-lab/battle_craft/issues/1)
- **DEV03｜一致判定與連線。** 已有本機固定步模擬與重播基準。房間、判定端、四人同步、延遲、斷線與公平性待驗證。[GitHub #2](https://github.com/xdxd-lab/battle_craft/issues/2)
- **DEV04｜戰爭迷霧。** 驗證隊友能觀察購兵意圖，並界定敵方可見的角色、信標、購買結果與部隊資訊。[GitHub #3](https://github.com/xdxd-lab/battle_craft/issues/3)
- **DEV05｜3D 美術與實機。** 原創兵種外觀、背景與命名待設計，目標桌面與手機的場景表現及操作待驗證。[GitHub #4](https://github.com/xdxd-lab/battle_craft/issues/4)
- **DEV06｜原作檔案。** 已整理鏡像地圖與版本證據，原論壇附件身分待核實。[GitHub #5](https://github.com/xdxd-lab/battle_craft/issues/5)
- **DEV07｜對局節奏與規則。** 新手試玩先量測從開局到首次移動、理解站樁自動購兵、首次成交的時間，再評估是否加入引導或練習模式。一般對局沿用本輪數值。經濟、核心、過載、飛行兵、魔法與全地圖控制仍可按後續試玩調整。
- **DEV08｜顯示設定。** 血條與工程師事件紀錄的切換待實作，目前維持可見。

### 研究證據及本機封存

2026-11-26 的 DEV05 四席版面預覽已交付。以 16:9 橫式為主，北／西／南／東的場外購買區各在西北／西南／東南／東北。甲隊使用冷色，乙隊使用暖色，每席各有主輔色及席號。全景可切成固定隊伍基準或自己在下方中央的個人基準。獨立 `npm test` 和三張桌面畫面目視通過；鏡頭實際轉場、手機實機及更完整的效能量測待驗。購買區在隊內的相鄰關係不同，規劃迷霧時要用兩席各自的畫面驗收。

GitHub 目前保留研究結論、樣本雜湊、購買表、公開來源連結、交接快照和遊戲建置來源。SCX 地圖、CHK 與完整 Trigger 匯出未公開；[研究報告](battle_craft-research.md)說明如何按鏡像、雜湊與工具版本重新取得和分析。原論壇 RAR 尚未取得，鏡像版本與該附件的逐位元組關係未能確認。

> 2026-12-18（台北）補註：上述取得狀態已更新。2026-11-29 的[研究報告](battle_craft-research.md)已記錄取得及解包結果，見本頁上方 #5。

DEV06 新增 [15 組地空兵種與用詞比對](BATTLECRAFT-UNIT-REFERENCE.md)，並在[研究報告的歷史畫面段落](battle_craft-research.md#歷史畫面與介面)記錄 SC1 鏡像資料與 SC2 作者實機畫面的來源界線。

已比對兩批歷史 HTML。只有原始 v3 的購兵邏輯有實質差異，已收錄為[最初交付的 v3 快照](archive/battle_craft-v3-original.html)；其他差異是標題、下載檔名或授權註解的呈現，無需重複入庫。私人對話連結未公開，GitHub 交接以此頁及[開發指南](DEVELOPMENT.md)為準。

### 2026-11-28 雲端接手

- 同版對照：GitHub 基準 `81b704a`。四席九兵種的這批既有行為定名 v5-9；雲端候選更新首頁、單檔模板／離線標題與文件，保持舊網址與重播格式 7。重建前後的遊戲 JS bundle 完全相同；新開發才從 v6-0 起。
- 雲端 Node.js 24.22.3、npm 11.19.1、Python 3.12.14，依鎖檔裝好 esbuild 0.24.0。若 npm 預設快取不可寫，可用 `npm ci` 的 `--cache` 選項指定可寫入的快取目錄，不用改鎖檔。完整建置與 `npm test` 通過。844×390 雲端 Chrome 開啟標記版、選席、9 個購兵按鈕及重播格式 7 通過；原基準的窄橫式 HUD 回歸在五種視窗通過。未作實體手機／原版遊戲測量。
- 兩份公開鏡像已在雲端獨立重取並對上既有雜湊；其他本地檔案未假設已同步。可先用 [v6-0 戰鬥參考](BC-V6-COMBAT-REFERENCE.md) 的引擎表、兩圖覆寫與原版飛彈量測計畫接續。已有工作方式從 [AGENTS.md](../AGENTS.md) 與[開發交接](DEVELOPMENT.md) 進入。
