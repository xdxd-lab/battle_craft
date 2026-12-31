# BaattleCraft 交接入口

本儲存庫的目前狀態與未決事項見 [research/STATUS.md](research/STATUS.md)，已確認的購兵與 2v2 方向見 [research/DEVELOPMENT.md](research/DEVELOPMENT.md)。兩次 v2 分支、主線原型及 3D Garden 經驗見[原型經驗與開發建議](research/PROTOTYPE-LESSONS.md)。[README.md](README.md)列出可玩版本與建置方式。[GitHub Issues](https://github.com/xdxd-lab/battle_craft/issues)追蹤後續工作。

- 遊戲顯示名稱為 **BaattleCraft**，儲存庫與檔名使用 `battle_craft`。研究原作時保留來源名稱 `BattleCraft`。
- [兵種中文名稱對照](research/BC-UNIT-NAMES.md) 是專案自寫說明與兵種表的用語基準。
- 種族用語：Protoss 中文統一使用「神民」，英文 Protoss 保留。引用外部原文、Trigger／CHK 字串、第三方授權與歷史快照時照原文保留，不追改。自模擬版本 6 起，[兵種表](dev02-four-seats/roster.mjs)已包含刺蛇（Hydralisk）、破壞能（Archon）與死靈式戰機（Wraith）。
- 現行版號與版本史以根目錄 [README.md](README.md) 為準。
- 原作 SC1、SC2 重製版與 Web 原型的規則應分別標示來源。[研究報告](research/battle_craft-research.md)保留來源界線。
- 3D Garden 模型是遊戲素材來源，`3d_garden` 是其他專案和技術試作位置。雲端環境沒有此路徑，請以本儲存庫的 `assets/3dgarden/` 為準。現有模型的來源與條款見 [assets/3dgarden/README.md](assets/3dgarden/README.md)。
- 開發需要 Node.js、npm 與 Python 3。在根目錄執行 `npm ci` 安裝依賴，再用 `npm run build` 建置 v3、v4、v5、dev05-layout 和 dev02-four-seats。v1、v2、v5-2 是歷史快照，不經建置。請修改來源檔，勿手改 `*.generated.js` 或 `*.bundle.js`。GitHub Pages 使用手寫的根目錄 `index.html`。
- 維護歷史單檔時，v3 由 [build.py](v3/build.py) 在 v2 的 HTML 上疊加 `v3/garden-layer.js`。v4、v5 各自以同目錄的 `game.js` 和 `template.html` 建置。請從這些來源重建，避免直接編輯輸出的 HTML。
- 重播與歷史基準測試以 Node.js 20.18.0（見 `.nvmrc`）驗收。Node.js 26、Chrome 等環境的 `Math.sin`、`Math.cos`、`Math.atan2` 末位差異可能導致 `test:browser:replay` 或 cadence v22 的重播摘要不符。`qa-weapon-boxes-v17.mjs` 的 v9–16 基準在 Node.js 20.18.0 重算吻合，在 Node.js 26.13.1 會從 v9 開始不符，詳見 [Issue #76](https://github.com/xdxd-lab/battle_craft/issues/76)。
- 執行 `npm test` 跑基礎測試。建置後執行 `npm run test:browser` 驗收 HUD、v5 和 DEV02 的 UI 行為。另跑 `npm run test:browser:replay`，嚴格比對 Node 與 Chrome 的終態摘要和事件數，涵蓋 v6-0（模擬 8）原有檢查點與 v6-60（模擬 67）南席終局。兩項結果分開回報，皆需 Chrome，可用 `CHROME` 指定執行檔。使用 Node.js 20.18.0 時，請在測試指令前加上 `NODE_OPTIONS=--experimental-detect-module`，瀏覽器測試則用 `NODE_OPTIONS="--experimental-detect-module --experimental-websocket"`。其他 `test:*` 指令見 [package.json](package.json)。

本機 `research/local-source/` 已列入 `.gitignore`，保留第三方 SCX、完整 Trigger 匯出與私人對話連結，並未隨公開儲存庫分發。接手者可依研究報告中的鏡像連結、樣本雜湊及 scmJS 指令重建公開來源的分析資料。
