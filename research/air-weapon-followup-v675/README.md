# v6-75｜女武神待發火箭、空中旁傷與海盜罕見偏位校準

2026-12-24 台灣時間；基準正式 v6-74／格式75，main `3cfd96cc3b436f5a5108c5fddfa94221074ba1b0`（F75 遊戲判定由 `ee06fb153eceb0ba44e3dbbc34f12cc9579b4a38` 起，新對局格式76）。依使用者本日晚間繼續研究、已證實的調整適時進版指示，整合三個已獨立經過驗證的候選。保留先前明確的「已付不吞兵」公平性例外、三種砲塔各限一次、80 活躍彈體門檻；不調整出兵、碰撞、索敵、發礦或武器冷卻。

## 判定與來源

固定第三方引擎 OpenBW [`4b046d5f65302b10cb0a745f0fecd37ec85b20a8`](https://github.com/OpenBW/openbw/tree/4b046d5f65302b10cb0a745f0fecd37ec85b20a8)；同系 SPEED SCX SHA-256 `732e54aeae8d47257105a4d735f4fb30be4951b362587c42c19e3bf968de324f`（94 條觸發，同系對照地圖；不是再次取得的 2009 原附件）。原附件的 93 條 CHK 數值沿用既有稽核；原生控制在第三方引擎中停用地圖觸發、固定位置及按需設定高 HP，不是暴雪 2009 客戶端的逐幀證明，也不代表實際對局發生率。

1. **女武神（#58，Halo #103）原靶死亡／轉控的待發火箭。** 購買、射擊間隔、四對八枚名義齊射及每枚容量檢查保持不變。只有將要出膛而原鎖定目標已不存在／死亡的火箭取消；已成功出膛的不撤回。成功的控制能力事件當下，若射手遭俘，或原靶這次被轉成發射者隊伍，消除對應尚未出膛的那輪火箭；同一 tick 立即轉回也不復活該輪。仍敵對的轉席不一律取消。走出射程本身不取消接受中的齊射；未發射無索引進位，既有飛行彈追蹤／轉控傷害保護不變。
   - [逐枚用當前攻擊指標](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L14680-L14700)、[所有權改變](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L2882-L2917)、[清除引用](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L12716-L12775)。
   - 同系原生控制：原靶在 F11 前死亡或真正控制，首輪只有 F1 首對；保持存活、單純走遠仍八枚。若在 F12 前死亡時第二對已出，留四枚。四種子自然擊殺由首輪原網頁八枚改為四枚，下一次實際攻擊仍保留合法續射與已成功索引。重複轉回在 26+26 個直接配對控制中，逐步只看最後隊伍不夠，事件鎖才可捕捉兩次轉控；加死亡檢查後直接原生配對 140/140 總數相同，100/140 每架也相同；另外 40 個是 79 槽的優先順序差異，不把僅總數相同稱為動作全同。
2. **女武神空濺外緣及無敵條件。** 仍按原 5／50／100 原圖像素和兩階段旁傷；先使用 source finder 內框的半開邊界作候選篩選，再進入既有外框距離判定。只針對 Halo，不改射程或旁傷半徑；無敵旗標必須在候選集合建立時排除，不能抽中全傷對象或第二輪旁傷。針對 8 種可購空軍、方向、邊界、不同席位、無敵的 1152 個固定點實測，舊 F75 224 差，F76 0 差。
   - [兩階段旁傷](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L13755-L13823)、[finder](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L15582-L15686)。
3. **海盜攻擊機（#60，#100）罕見偏位的定點換算。** 保留既有低位元命中偏位 roll（包含 1/256 分支）、命中目標點、亂數串流及濺射選擇。僅在觸發偏位時，從已驗證 256 朝向、30 原圖像素的整數 XY 位移表取值，不使用舊浮點三角函數取整的近似。32/256 個強制偏位方向原本差一像素；256/256 新版與來源一致、不偏位也全不變。147456 個刻意固定點幾何／傷害對照中舊有 2560 差、新為 0；其中 3025 個重跑真 `step()` 全吻合。真正武器發射控制的落點(-39,0)→(-40,0)，可使某外緣目標的框距 50→51，二分之一傷改四分之一傷。不代表強制偏位測例的頻率就是實際戰場頻率。
   - [OpenBW 固定點武器彈體建立](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L14476-L14575)、[固定方向座標函式](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h)。

## 這輪不進版哪些項目

80 活躍彈體門檻仍依既有 F73 的 Web 計數和處理階段，不混入「最後一個槽由誰取得」的全域原生排序候選、原生回收物件池殘留散布索引或混合首對／後續彈相位仲裁；亦不改海盜連射、其他武器共用亂數、聖甲蟲／自殺蟲的 #82／#55 無敵旗標、索敵、空軍排斥、採礦、部署觸發相位。本輪沒有加入 OpenBW 的 hidden/cloak 物件機制，既有合法已飛行彈命中轉控的網頁保護仍有與原生不同的情況。這些是待研究範圍，不是永久禁止另行實作。

## 整合驗證

- `npm run build`、`npm test`、`npm run test:v675` 全退出 0。新套件包含 255 項 Halo 首輪／槽／旁傷／所有權／舊塔、1152 個原生固定點、960 個成功控制命令控制、735 個海盜可攜固定點（其中 480 真 `step()`）；同場整合而不是把此前獨立候選的結果直接當成整合版驗收。
- 完整海盜外部研究數值重跑 147456 個幾何控制、3025 個真 step、256 個方向、256 個不偏位、F65/72/73/74/75 共2560個舊點比對，全部相同；另 43+3 個舊格式 replay 的完整 state/log/marks/digest 相等。
- 對照現行 F75 完整模擬，均以同一舊格式運作：F69..F75 各2種子、四席 8400 步／8966 事件逐步深度相等。另一 620 個實際付費控制、原靶清除、轉回、雙席與容量控制，F75 的 births/trace/summary/impacts/commands 共 123821 列逐位元相同；F76 的首31幀逐射手發數 620/620 和先前 event+death 候選相同。兩個後續轉控控制（10065、10080）因本輪空濺修正發生預期後續差異：F35 起旁傷損失不同，另一架靶 B 在 F90/91 仍有88HP，舊候選已有負HP，於是新 F76 可發剩兩枚 F95/96；最後 B 均死亡。這不是容量排序改動，也不能要求新規則的實戰結果一律維持舊局。
- 原本 43 份歷史 replay 基準全部通過；v670、v671、v672、v673、v674（含大量待發壓力）、v650、Scarab、combat 組回歸全部退出0。F76 新重播可匯出/驗證，F77 不支援的嚴格拒絕仍測。既有 86 個非離線生成的歷史頁／獨立 verifier 文件逐位元相同。F76 匯入依賴全部刷新 `?v=675`，新增 finder alias 恰一次；F76 freeze worker 另檔。
- 真實 HTTP Chromium 158.0.8127.0／Linux SwiftShader，同一暖快取 profile，實際 390×844 直式選席／選女武神／讀存檔：v6-74 北席 F75 215 步摘要 `708bbd2b`，v6-75 南席 F76 256 步摘要 `8b0b1fc8`。F76 實際 UI 匯入自己的紀錄通過，獨立 worker 同時核對 F76、F75 舊記錄通過，零頁面／runtime errors，程序退出0。這是單一雲端平台的功能 smoke，不是實體手機或 Mac 的效能結果；未改 #76 已知跨 JS 引擎嚴格摘要議題。
- 測試環境 Linux x86_64、Node 24.24.0 / V8 13.6.233.17-node.66、npm 11.21.3、Python 3.12.16、esbuild lock 0.24.0；本輪未用本機 SwiftShader 以外的繪圖後端驗證實機。

## 重跑與研究資產

```sh
npm ci  # 依鎖版準備；本輪複用基準已安裝依賴
npm run build
npm test
npm run test:v675
node dev02-four-seats/qa-extended-attack-cadence.mjs --json
node research/air-weapon-followup-v675/legacy-parity.mjs /path/to/official-F75/dev02-four-seats/sim.mjs
BC_BASELINE=/path/to/official-F75 BC_RESEARCH=/path/to/extracted-corsair-fixed-offset-f74-candidate node research/air-weapon-followup-v675/validate-offset.mjs
# 從 repo 根開 HTTP server，再執行實際瀏覽器驗收（CHROME 指可用執行檔）
python3 -m http.server 8885 --bind 127.0.0.1
CHROME=/path/to/chromium node research/air-weapon-followup-v675/browser-qa.mjs
```

完整獨立研究包：`Valkyrie-F74-candidate.zip`、`Halo-F75-control-order-research.zip`、`corsair-fixed-offset-f74-candidate.zip`；本 repo 僅存可攜控制產生的數值資料、可重跑腳本和 release 記錄，不存 SCX、MPQ、原始遊戲素材或完整引擎副本。原生重建須合法自備所標版本素材。完整退出碼見 [validation.tsv](validation.tsv)。
