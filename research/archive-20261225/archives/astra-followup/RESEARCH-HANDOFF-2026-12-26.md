# 《十字對衝》Dot#2 交接備份｜2026-12-26 晚（台灣時間）

**用途：找回已有成果，辨別可用結論與還不能改的地方。** 這是研究快照，不是遊戲發版。對照基準是 [v6-76／F77 固定提交](https://github.com/xdxd-lab/battle_craft/commit/a409d44f623527cd03daec7b0489be03a986a64f)。2009 原附件的靜態資料、OpenBW 相容引擎元件、同系 SPEED 舊逐幀實錄、網頁正式版、網頁候選是五種不同證據。本日新增測試沒有重跑暴雪 2009 客戶端。

## 今日上午封存以後的兩項發現

**1. 長局可以下載，卻不一定能在目前頁面驗證。** 17:16 前後（台灣時間）記錄的固定 F77 合成測試：相同種子、無 AI、無指令的未完場狀態，第 54,000 步獲正式 worker 接受；第 54,001 步明確回覆 `ticks`，是在重播前拒絕，不是檔案損壞或摘要不同。兩筆真正生成的完整 JSON 見同目錄。30 模擬分鐘不是裝置牆鐘時間；沒拿玩家檔案，也沒有證明一般三 AI 對局必然能打過這個上限。三 AI 短跑到 4,903 步仍進行中，不能用來外推。標準為原生 V8 內正式 worker 的 onmessage，檔案與執行緒外殼為測試替身，沒有實體手機。下一步用真瀏覽器匯入兩檔核對說明，保留原始下載、正式 cap 和嚴格摘要；它與 #76 跨平台漂移是兩件事。[下載處](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/main.js#L1418-L1423)／[F77 驗證器](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/verify-record-v676.worker.mjs)／[UI](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/record-ui.mjs)。

**2. 橫向視窗只變 1 CSS px，路口的畫面位置可以變 85 px；這不是部隊位置改變。** 20:16 前後記錄的固定投影控制：甲隊全景、固定左欄及底欄，844×403 → 844×404 時路中心 X=422 → 507；1366×768 開圖鑑 X=788 → 638；把圖鑑固定開啟，1099→1100×700 時 X=654.5 → 505。原因之一是鏡頭左右預留的嚴格門檻 `w - 2*max(left,right) > 1.25*h`。這是以指定面板矩形跑正式幾何函式，並非真機故障、截圖或 FPS。請先用瀏覽器量實際矩形、四座核心及 `__dev02.screen(0,0,0)`；把遮住按鈕和鏡頭位置分開判斷，再決定是否改。隊伍近景的席位補償、個人近景 55°/1.5× 以及壓縮直式相容模式另測。[畫面條件](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/main.js#L337-L435)／[診斷投影](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/main.js#L1530-L1535)／[直式相容](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/portrait-overview.js#L1-L21)。見同目錄 CSV。

## 已經確定的底線

- v6-62 共用活單位 ID 和索敵索引、v6-63 地面鍵整數化、v6-64 安全的兩軸超距初篩均已發。距離採原引擎整數公式；畢氏向下取整、整張查表、平行索敵與空軍鍵不是已定正式替換。固定候選／順序的 49,338 個相容引擎實錄決策：原式 0 次換靶，畢氏向下取整 206 次。單次計算較快不能代替整局驗證。
- v6-74 已付整批保證送足，即使出口堵塞也不因重試少交或重扣；此為明確遊戲決定，不複製相容地圖暫存島塞爆丟兵的副作用。v6-75 已處理死靶待發火箭、轉控與空濺邊緣等；v6-76 是限定的聖甲蟲接觸／外圈、地下菌落命中位置修正，不是以下研究候選都已發。
- 18 兵種分 14 英雄 ID、4 普通 ID；27 個合法地／空武器模式、22 個武器。不可用普通兵的數值替代 SPEED 英雄覆寫。來源中的攻擊選擇不是一律打最近；先保留合法舊靶、候選順序、物件優先級和傷害／發射先後都可能影響結果。

## 待辦按「下一個能辨別原因的實驗」整理

| 項目 | 已獲得的證據 | 下一步／不可推論 |
|---|---|---|
| 聖甲蟲與新塔物件 | OpenBW 元件 768 生／換塔合成控制：同框同佔地，有新物件碰撞通知 762/768 起引信，無通知 469/768。F77 1,440 組四席合法購塔控制包含 288 例替換被鎖定的塔，舊彈不轉鎖新 ID。 | 先做「塔槽清舊 × 新物件通知」2×2，另測不重疊、實際經過塔槽、移動靶。自然樣本沒遇到不代表沒影響；別改所有判定框／放寬 10 px。原附件清塔動作仍缺原圖實跑。 |
| 掠奪者路口 | 1,200 組同快照只改可選靶，不動實體：553 次改靶，146 次由停瞄變移動；17→7 次發射。8 自然窗內 6 個走更遠，中位增量 32.70 px，150F 內未增加過線或存活。 | 分開記「開始動／通過路口／下一發／存活」，固定兵團位置比較攻擊移動指令重發的相位與有沒有射程內活靶；不能用走得早證明塞車改善。 |
| 自殺蟲 | 正常抵達後 96/96 轉 Guard→PlayerGuard，其中 40 次再攻擊；明示 Nothing 是另一種情境。補巡守的 48 組網頁留出：發射 268→285、有效命中 231→229、失效 37→56。雙方判定框和 3 px 原式保留。 | 逐幀拆死亡引用清除、索引退場、航點保存、下個合法決策幀；保留同／反向煞停負控制。提高發射數不是更接近原作。 |
| 巨人、一般兵、三種砲塔 | 巨人 1,120 組元件；30 次接受起手全在子砲座 #18，不等於出膛。三塔 223/224 px 可打、225 拒；48 個既有相容實錄的進射程→出膛中位 +13F，F77 +6F。代表地下菌落原生 F41 進射程→F57 鎖→F58 准→F68 發→F73 中，F77 F51 發→F56 中。 | 分開警戒、排序、起手、動畫出彈、扣血；保留可見列表生命期、同級前 16、共享亂數，別用統一加 7F 或改射程補差。一般兵 18 種的近遠同場留出另列。 |
| 反擊與異形蟲重播 | 即使相鄰來源幀與事件都一致，異形蟲 frameOnly 候選 5/5 個無來源幀前進的停止步都被正式 F77 拒絕；前後相鄰 10/10 接受，原版 15/15 接受，候選自行重跑 15/15 一致。 | 這是可重跑的預期失敗，不要放寬斷言、刪雜湊欄或跳過特定步。新語義要獨立格式，原驗證器保留；反擊暫改目標與改寫原路線另驗。 |
| 經濟、多人、裝置 | 支付、建立和搬運三段分開；購兵信標觸發掃描相位仍可能改短停留時買成的次數。雲端純模擬不足以證明手機 FPS 或多人網路品質。 | 四席近／遠／壅塞混合負載，分測幀時間、欠步和回礦；再驗雙／四端重送與重連、兩隊購兵迷霧、舊快取回放。實體測與 #76 不列為已過。 |

## 恢復與來源

- [固定總清冊](https://github.com/xdxd-lab/battle_craft/blob/e6a7054a4f1c95518070692537e05cb82ddcac86/research/archive-20261225/MANIFEST.json)列 259 個原始檔／552 分片、837,865,273 bytes；原 191 筆名稱與 SHA-256 都保留，增加 68 筆。本次另保存的小型交接資料**不計入上述固定清冊**。已另以 GitHub 實際位元抽查一件單片、一件雙片；不要解讀成全部 ZIP 再下載一次。
- [恢復腳本](https://github.com/xdxd-lab/battle_craft/blob/e6a7054a4f1c95518070692537e05cb82ddcac86/research/archive-20261225/restore_archives.py)：同一個提交取清冊、腳本和指定名稱的分片，相對路徑不動。例：`python restore_archives.py BattleCraft-F77-Warbringer-dynamic-holdouts-round4.zip ./warbringer-check.tmp.zip`；只在工具回報 OK 後改名保留。該完整檔 2,512,222 bytes，SHA-256 `72cfb55ccafac092e9d739924cb71e069fd390d4231a245ba83c73f2a3aa9e38`。
- [歷代里程碑／全待辦](https://github.com/xdxd-lab/battle_craft/blob/e6a7054a4f1c95518070692537e05cb82ddcac86/research/archive-20261225/archives/astra-followup/BC-MILESTONES-BACKLOG-20261226.md)；[三線第 5 輪](https://github.com/xdxd-lab/battle_craft/blob/e6a7054a4f1c95518070692537e05cb82ddcac86/research/archive-20261225/archives/astra-followup/ASTRA-SOL-ROUND5-20261226.md)；[合法購塔留出](https://github.com/xdxd-lab/battle_craft/blob/e6a7054a4f1c95518070692537e05cb82ddcac86/research/archive-20261225/archives/astra-followup/SCARAB-PURCHASE-CONTROL-GATE-20261226.md)；[全 18 兵種](https://github.com/xdxd-lab/battle_craft/blob/e6a7054a4f1c95518070692537e05cb82ddcac86/research/archive-20261225/archives/astra-followup/BC-ALL18-ACQUISITION-RESULTS-20261226.md)；[巨人和砲塔](https://github.com/xdxd-lab/battle_craft/blob/e6a7054a4f1c95518070692537e05cb82ddcac86/research/archive-20261225/archives/astra-followup/BC-ASTRA-SOL-GOLIATH-TOWER-RESULTS-20261226.md)；[任意停止步驗證](https://github.com/xdxd-lab/battle_craft/blob/e6a7054a4f1c95518070692537e05cb82ddcac86/research/archive-20261225/archives/astra-followup/BC-F77-FRAMEONLY-REPLAY-GATE-20261226.md)。

## 追加精確診斷條件

- Replay 短跑控制：seed 0、人類 S 閒置、N/W/E BOT，4,903 步時 340 單位、digest 46bec21d。正式 worker blob f21ada4ec1e7eb82c546d747d64c934c59edb609。
- 844 寬度的 viewport 邊界控制在 403→404 時右預留 170→0，左預留 170 固定，Y=126.1→126.6，相機距離及角度不變；假設底部 dock 為 110 px。1366 的 280 px dossier 右邊距 12。短高 844×404 開關 dossier 的 reserve 不變。
- 壓縮直式控制：980×2000 CSS viewport，412×892 screen CSS、coarse pointer、visualViewport scale .42，在 full overview 輸出 atlas scale 2.379；同尺寸桌機 fine pointer、scale 1 回 0；橫向回 0。這些皆為源碼驅動的合成控制。
- 用實際 UI 尺寸掃描 844×400–408 / 1097–1102×700，再做 1366×768 dossier toggle，逐步記錄路中心、四座塔投影及 HUD 真實矩形。獨立驗證按鈕遮擋；保留正式個人近景 pitch/zoom。此前使用者暫緩橫向 framing 發布，勿自行合併。
