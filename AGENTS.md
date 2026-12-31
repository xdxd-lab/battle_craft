# BaattleCraft 協作與交接

1. 先看 [現況與待辦](research/STATUS.md) 和 [開發交接](research/DEVELOPMENT.md)，再看現有程式、測試與版本歷史。這是《星海爭霸：怒火燎原》玩家地圖「十字對衝」的復古 Web 試作，不是重做整套 StarCraft。遊戲顯示名稱為 **BaattleCraft**，儲存庫與檔名使用 `battle_craft`。研究原作時保留來源名稱 `BattleCraft`。
2. **v5-9** 是歷史四席九兵種版（重播格式 7）；`DEV02` 是開發代號／相容路徑。後續自 **v6-0** 接續，現行版號與版本史以根目錄 [README.md](README.md) 為準。版本標籤、重播格式與上游史料版號不可混用。不改歷史存檔或重播判定；有實質判定更改才評估新模擬格式。以來源模板重建單檔 HTML，不只手修生成檔。
3. 思路是小步打磨，不一次搬入整套原遊戲。對關鍵機制、版本差異、設計與驗收口徑，採「主負責人＋獨立高推理覆核」往返。把採納的理由、反證及仍未確認的部分寫回現行文件。例行工作不用為了數量另外開代理。
4. 分開標示 BW 引擎預設、每一份 SCX 實際生成／覆寫、SC2 重製版、本作設計值。先找 [歷史地圖與來源](research/battle_craft-research.md)、[v6-0 戰鬥參考](research/BC-V6-COMBAT-REFERENCE.md)、[九兵種](research/BC-NINE-UNITS.md)。找不到證據就記缺口，不以顯示名稱、DPS、畫面動畫或 SC2 規則補猜。
5. 新材料先核對原有來源清單；記來源、名稱、可重取版本／雜湊、授權、處理及去向。歷史地圖、完整觸發匯出、受限制素材、私人連結與本機資料不進公開庫。不可把「沒在 GitHub 看到」當作本機從來沒有；記候選缺檔、需核對的決定、何種證據能補足。
6. 依下方「建置與驗收」執行。新改動記日期、基準提交、受影響版本、來源及實際通過的測試。沒有實機／原版驗證就據實標明。
7. 先讀懂舊紀錄再寫新紀錄。每筆新交接都標日期／時區、玩家版號、模擬／重播格式（如適用）、基準提交、證據與狀態；原作樣本另標來源自己的版本或雜湊。舊資料有歧義才補日期或版本，用有日期的旁註，保留原文和當時的判斷。詳見[紀錄的日期與版本](research/DEVELOPMENT.md#紀錄的日期與版本)。

## BaattleCraft 交接入口

已確認的購兵與 2v2 方向見 [research/DEVELOPMENT.md](research/DEVELOPMENT.md)。兩次 v2 分支、主線原型及 3D Garden 經驗見[原型經驗與開發建議](research/PROTOTYPE-LESSONS.md)。[README.md](README.md) 列出可玩版本與建置方式。[GitHub Issues](https://github.com/xdxd-lab/battle_craft/issues) 追蹤後續工作。

- [兵種中文名稱對照](research/BC-UNIT-NAMES.md) 是專案自寫說明與兵種表的用語基準。
- 種族用語：Protoss 中文統一使用「神民」，英文 Protoss 保留。引用外部原文、Trigger／CHK 字串、第三方授權與歷史快照時照原文保留，不追改。自模擬版本 6 起，[兵種表](dev02-four-seats/roster.mjs)已包含刺蛇（Hydralisk）、破壞能（Archon）與死靈式戰機（Wraith）。
- 3D Garden 模型是遊戲素材來源，`3d_garden` 是其他專案和技術試作位置。雲端環境沒有此路徑，請以本儲存庫的 `assets/3dgarden/` 為準。現有模型的來源與條款見 [assets/3dgarden/README.md](assets/3dgarden/README.md)。

本機 `research/local-source/` 已列入 `.gitignore`，保留第三方 SCX、完整 Trigger 匯出與私人對話連結，並未隨公開儲存庫分發。接手者可依研究報告中的鏡像連結、樣本雜湊及 scmJS 指令重建公開來源的分析資料。

## 建置與驗收

- 開發需要 Node.js、npm 與 Python 3。在根目錄執行 `npm ci` 安裝鎖版依賴，再用 `npm run build` 建置 v3、v4、v5、dev05-layout 和 dev02-four-seats。v1、v2、v5-2 是歷史快照，不經建置。請修改來源檔，勿手改 `*.generated.js` 或 `*.bundle.js`。GitHub Pages 使用手寫的根目錄 `index.html`。
- 維護歷史單檔時，v3 由 [build.py](v3/build.py) 在 v2 的 HTML 上疊加 `v3/garden-layer.js`。v4、v5 各自以同目錄的 `game.js` 和 `template.html` 建置。請從這些來源重建，避免直接編輯輸出的 HTML。
- 重播與歷史基準測試以 Node.js 20.18.0（見 `.nvmrc`）驗收。Node.js 26、Chrome 等環境的 `Math.sin`、`Math.cos`、`Math.atan2` 末位差異可能導致 `test:browser:replay` 或 cadence v22 的重播摘要不符。`qa-weapon-boxes-v17.mjs` 的 v9–16 基準在 Node.js 20.18.0 重算吻合，在 Node.js 26.13.1 會從 v9 開始不符，詳見 [Issue #76](https://github.com/xdxd-lab/battle_craft/issues/76)。
- 執行 `npm test` 跑基礎測試。有 Chrome 時，建置後執行 `npm run test:browser` 驗收 HUD、v5 和 DEV02 的 UI 行為。另跑 `npm run test:browser:replay`，嚴格比對 Node 與 Chrome 的終態摘要和事件數，涵蓋 v6-0（模擬 8）原有檢查點與 v6-60（模擬 67）南席終局。兩項結果分開回報，皆需 Chrome，可用 `CHROME` 指定執行檔。使用 Node.js 20.18.0 時，請在測試指令前加上 `NODE_OPTIONS=--experimental-detect-module`，瀏覽器測試則用 `NODE_OPTIONS="--experimental-detect-module --experimental-websocket"`。其他 `test:*` 指令見 [package.json](package.json)。

## 新增版本要改哪些地方

以 v6-76／F77 → v6-77／F78（`a409d44..80f15bc`）為例，以下模組均在 `dev02-four-seats/`。

1. 判定有變時，在規則模組（例 `combat.mjs`）新增 `TOWER_ESCAPE_VERSION = 78` 這類常數，依對局版本啟用，保留舊版行為。此例也改了 `defense-tower.mjs`、`ground-occupancy.mjs`。`sim.mjs` 匯入、匯出常數並登記 `GEOMETRY`，保留原有 `VERSION`。`main.js` 的 `MATCH_VERSION` 白名單加入新常數。
2. 在 `build.py` 將 `DRAFT` 設為比 `PUBLISHED` 末列更新的一列。欄位參照已發布的 `(77, 78, '加購砲塔下的部隊脫困', 106)`，依序為 v6 子版號、對局格式、副標、版本化 URL 數。新模組先從 v6-69 的 import map 排除，再於 `next_page` 用 `if version == NN` 在首用版本插入，每新增一個模組，該版的版本化 URL 數加一（參照 `halo-cap.mjs`、`halo-air-finder.mjs`）。漏插可能仍建置成功，須核對新入口的 import map 含該模組。v6-24、v6-49 HTML 是輸入檔，勿刪。
3. `npm run build` 產生入口 `battle_craft-v6-77.html` 和由 `verify-record-worker.mjs` 打包的 `verify-record-v677.worker.mjs`。已有 worker 會略過，定稿前先刪除草稿 worker 並重建，再將該列移入 `PUBLISHED`、設回 `DRAFT = None`。發布前若再改規則，先將該列移回 `DRAFT`，再刪除草稿 worker 並重建。定稿後再建置，核對 `data-match`、`data-record-worker`、`?v=677` 及歷史檔案無變動。已發布 worker 缺檔須從 Git 還原。
4. 在 `qa-verify-record.mjs` 加入新格式正例，未知版本反例移至下一號。新增如 `qa-tower-escape-v677.mjs` 的回歸測試，在根目錄 `package.json` 登記指令。依上節驗收並跑 `npm run test:v676`、`npm run test:v677`，涵蓋前後兩版。
5. 更新根目錄 `index.html` 的主入口、上一版連結與說明、`README.md` 首行「最新正式版」連結與版本史及 `research/STATUS.md` 交接。新入口與 worker 一併提交。
