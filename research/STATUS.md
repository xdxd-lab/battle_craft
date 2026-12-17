# BaattleCraft 現況與後續交接

## Dot 接手摘要（2026-12-18，台北時間）

交接基準為 `main` 的 `5f4af9d`，玩家版 [v6-60](../dev02-four-seats/battle_craft-v6-60.html)，模擬／重播格式 **67**。本頁在文件分支 `dev/t24-research-sync` 的 `5f058ef` 上追加。先核對 [README](../README.md) 和目前提交。T26、T27 各自從 `5f4af9d` 開出，交接時仍待推送，主線尚未包含這兩批功能和測試。

### 主線已有的變更

| 變更 | 接手時要注意的事 |
| --- | --- |
| [PR #75](https://github.com/xdxd-lab/battle_craft/pull/75) · `9519983` | 整理建置說明、四席購兵區幾何與 HUD。新增 [visibleShopEvents](../dev02-four-seats/visibility.mjs) 與測試。友方保留進入、離開、等待及購買事件，敵方只見購買結果，不含餘額與花費。 |
| [PR #77](https://github.com/xdxd-lab/battle_craft/pull/77) · `5148702` → [PR #78](https://github.com/xdxd-lab/battle_craft/pull/78) · `b48b8e4` | #77 曾換成 Node 26 的模擬 9–16 雜湊。#78 確認原值在 Node 20.18.0 吻合，還原原值並加入 [.nvmrc](../.nvmrc)。見 [#76 更正](https://github.com/xdxd-lab/battle_craft/issues/76#issuecomment-7785553154)。 |
| [PR #79](https://github.com/xdxd-lab/battle_craft/pull/79) · `5f4af9d` | 分開跑瀏覽器 UI 與跨端嚴格比對。後者保留 v6-0（模擬 8）的 25 筆檢查點，另加 v6-60 南席終局。 |

### Dot 首跑對照（待驗）

在乾淨副本的儲存庫根目錄選用 **Node.js 20.18.0**。若已載入 nvm，可先執行 `nvm install && nvm use`。每個新 shell 都要確認版本，舊交接中的 Node 24 是當時環境。記錄完整提交、執行環境與各項退出碼。

```sh
git rev-parse HEAD
node -p '[process.version, process.versions.v8, process.platform, process.arch]'
test "$(node -v)" = v20.18.0 || exit 1
npm -v
python3 --version
export NODE_OPTIONS=--experimental-detect-module
npm ci
npm run build
npm test
npm run test:defense
node dev02-four-seats/qa-extended-attack-cadence.mjs --json
```

本機建置與上述測試通過，包含模擬 1–16 的歷史雜湊和 43 筆舊版重播。若有 Chrome，記下版本，必要時指定 `CHROME`，在同一 shell 分開執行下列兩項。若沒有 Chrome，標明未驗。

```sh
export NODE_OPTIONS="--experimental-detect-module --experimental-websocket"
npm run test:browser
npm run test:browser:replay
```

本機 Chrome 159.0.8154.59 的 UI 測試通過。跨端測試退出碼為 **1**，26 行中有 8 筆摘要、6 筆事件數不符。以錯誤訊息的編號（從 1 起算）核對，摘要差異在第 1、6、7、21、23、24、25、26 筆，事件數差異在第 1、6、7、23、24、26 筆。保留整張表逐行對照，別只看錯誤總數。先排除版本、旗標與啟動失敗，再調查新增差異。不要據此更新歷史雜湊或放寬斷言。Dot 尚未在同版環境重跑，本輪亦未驗 Safari、Firefox 或實體手機。

### [Issue #76](https://github.com/xdxd-lab/battle_craft/issues/76) 仍開啟，列為[已知限制](https://github.com/xdxd-lab/battle_craft/issues/76#issuecomment-7811979035)

[T22 實驗](https://github.com/xdxd-lab/battle_craft/issues/76#issuecomment-7812246188)使用模擬 67、種子 20261126、南席五筆購兵指令。第 115 步首次出現步末狀態差異。南席 12 號陸戰隊移動時，兩端的 `Math.atan2` 結果相差 1 ULP。只替換該次結果，當步狀態與事件即一致。全局改用 Chrome 的 `sin`、`cos`、`atan2` 回傳值，Node 重算的完整終局狀態與事件也吻合。

| 同一局 | 步數 | 結果 | 摘要 | 事件數 |
| --- | ---: | --- | --- | ---: |
| Chrome | 8133 | 甲隊勝 | `ac745340` | 3040 |
| Node，按原紀錄步數 | 8133 | 尚未結束，東席核心仍有 9999 HP | `716bfee0` | 2964 |
| Node，跑到自身終局 | 8550 | 甲隊勝 | `43640edb` | 3108 |

Node 晚 417 步（13.9 秒）結束。死亡、購買、存活兵力與經濟都不同。這一局勝方相同，不能推論其他場次也相同。

### 已在本機驗收，待推送

- **T26** · `dev/t26-verify-record` · `06ab257`。工程模式可下載 JSON，選席或結算畫面可匯入。Worker 在本機呼叫 `verifyRecord(json)` 檢查格式、版本、種子、席位及指令，以 `replay` 重算步數和摘要。可取消，上限 4 MiB、54,000 步。Chrome 匯入上例完整紀錄通過。摘要吻合不證明檔案來源，跨引擎仍受 #76 影響。
- **T27** · `dev/t27-simplify` · `5c0d5a2`。簡化範圍傷害、守軍撤退、三個版本選擇函式與席位介面資料。先鎖定模擬 3、8、17、67 各 180 步的狀態與事件，再抽出 `stepRoster` 的恢復、彈跳、移動和陣亡結算。59 個版本抽樣、96 組席位欄位與鍵序皆吻合。
- 兩支各自通過建置、基礎、防守及瀏覽器 UI 測試，跨端 26 行都與 #79 一致。**合併後仍須重驗**，尤其兩支都在 `package.json` 的 `test` 加了案例，整合時要保留 `qa-verify-record.mjs` 和 `qa-roster-order.mjs`。

### [Issue #1–#5](https://github.com/xdxd-lab/battle_craft/issues) 現況

2026-12-18 核對 GitHub，五項皆開啟。下列進度已納入開單後的實作與研究。

| 議題 | 已有證據與下一步 |
| --- | --- |
| [#1 四人 2v2](https://github.com/xdxd-lab/battle_craft/issues/1) | 已有[四席原型](DEV01-DEV02-SLICE.md)、單人加三電腦與完整勝負流程。仍需核對四人配置、合作節奏及真人試玩驗收。 |
| [#2 一致判定與重播](https://github.com/xdxd-lab/battle_craft/issues/2) | 主線有固定步模擬與匯出，T26 補本機驗證。兩端及四端的同時操作、重送、延遲與重連仍未驗。 |
| [#3 戰爭迷霧](https://github.com/xdxd-lab/battle_craft/issues/3) | #75 完成購兵事件過濾與測試，尚未接入事件顯示或傳輸。需從兩隊畫面檢查意圖遮蔽、殘留資訊與購買結果。 |
| [#4 裝置效能](https://github.com/xdxd-lab/battle_craft/issues/4) | 已有畫質切換與桌面畫面對照。待選定目標裝置與兵量，量測幀時間、繪製呼叫、材質成本、載入時間與可讀性。 |
| [#5 SPEED 原附件](https://github.com/xdxd-lab/battle_craft/issues/5) | 已取得並解包 [2009 年論壇附件](BC-SPEED-2009-SOURCE-NOTES.md)。[校驗表](battle_craft-scx-checksums.csv)中原附件 SCX 的 SHA-256 與 10 個 SPEED 鏡像均不同。引用時區分原附件與 2tzpVkp9 鏡像，按樣本核對 Trigger 差異。 |

**暫緩項目**。傳輸層等到要做真人同房或跨裝置同步時，再決定判定端、訊息可見性與重送策略。T10 的跨引擎數值統一方案也暫緩。若要承諾不同瀏覽器只靠指令精確重播、以跨端摘要裁決或採鎖步聯機，須在推出前重評。若只由固定環境判定、客戶端接收狀態或快照，可先沿用 Node 驗收約定。

## 2026-12-18 交接補註（台北時間）

核對基準為 `5f4af9d`（v6-60，模擬 67）。[2026-11-26 的本機交接紀錄](archive/local-workspace-20261128/research/STATUS.md)補足了下列歷史進度。

- **DEV08 顯示設定**。下文「切換待實作」已過時。四席離線版在 `7fa4ebe` 已可分別切換血條和事件紀錄。現行 [main.js](../dev02-four-seats/main.js) 仍有兩個獨立開關，初始值皆為開啟。一般模式右欄顯示單位介紹，查看戰況紀錄需進入工程模式。
- **DEV05 畫質比較**。早期地表試作（`18b3efd`）在同一桌面鏡頭下，標準與高解析的觀感接近，但兩者都少了場外亮點。後續高細節版（`61d0814`）把星點獨立成層。比較舊截圖時，需分開看貼圖解析度與星點圖層，也要記錄實際畫布尺寸。當時高畫質的 1600×900 CSS 畫面使用 2400×1350 畫布，這次未重測裝置效能。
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

2026-11-26 的 DEV05 四席版面預覽已在本機 `dev05-layout` 分支交付（`8d95663`）。以 16:9 橫式為主，北／西／南／東的場外購買區各在西北／西南／東南／東北。甲隊使用冷色，乙隊使用暖色，每席各有主輔色及席號。全景可切成固定隊伍基準或自己在下方中央的個人基準。獨立 `npm test` 和三張桌面畫面目視通過；鏡頭實際轉場、手機實機及更完整的效能量測待驗。購買區在隊內的相鄰關係不同，規劃迷霧時要用兩席各自的畫面驗收。

GitHub 目前保留研究結論、樣本雜湊、購買表、公開來源連結、交接快照和遊戲建置來源。SCX 地圖、CHK 與完整 Trigger 匯出未公開；[研究報告](battle_craft-research.md)說明如何按鏡像、雜湊與工具版本重新取得和分析。原論壇 RAR 尚未取得，鏡像版本與該附件的逐位元組關係未能確認。

> 2026-12-18（台北）補註：上述取得狀態已更新。2026-11-29 的[研究報告](battle_craft-research.md)已記錄取得及解包結果，見本頁上方 #5。

DEV06 新增 [15 組地空兵種與用詞比對](BATTLECRAFT-UNIT-REFERENCE.md)，並在[研究報告的歷史畫面段落](battle_craft-research.md#歷史畫面與介面)記錄 SC1 鏡像資料與 SC2 作者實機畫面的來源界線。

已比對兩批歷史 HTML。只有原始 v3 的購兵邏輯有實質差異，已收錄為[最初交付的 v3 快照](archive/battle_craft-v3-original.html)；其他差異是標題、下載檔名或授權註解的呈現，無需重複入庫。私人對話連結未公開，GitHub 交接以此頁及[開發指南](DEVELOPMENT.md)為準。

### 2026-11-28 雲端接手

- 同版對照：GitHub 基準 `81b704a`。四席九兵種的這批既有行為定名 v5-9；雲端候選更新首頁、單檔模板／離線標題與文件，保持舊網址與重播格式 7。重建前後的遊戲 JS bundle 完全相同；新開發才從 v6-0 起。
- 雲端 Node.js 24.22.3、npm 11.19.1、Python 3.12.14，依鎖檔裝好 esbuild 0.24.0。若 npm 預設快取不可寫，可用 `npm ci` 的 `--cache` 選項指定可寫入的快取目錄，不用改鎖檔。完整建置與 `npm test` 通過。844×390 雲端 Chrome 開啟標記版、選席、9 個購兵按鈕及重播格式 7 通過；原基準的窄橫式 HUD 回歸在五種視窗通過。未作實體手機／原版遊戲測量。
- 兩份公開鏡像已在雲端獨立重取並對上既有雜湊；其他本地檔案未假設已同步。可先用 [v6-0 戰鬥參考](BC-V6-COMBAT-REFERENCE.md) 的引擎表、兩圖覆寫與原版飛彈量測計畫接續。已有工作方式從 [AGENTS.md](../AGENTS.md) 與[開發交接](DEVELOPMENT.md) 進入。
