# BaattleCraft 協作與交接
1. 先讀 research/STATUS.md、research/DEVELOPMENT.md；README.md 為現行版號與入口。遊戲名 BaattleCraft，庫名 battle_craft；研究原作稱 BattleCraft，Protoss 稱神民，引用原文不改。兵種用語見 research/BC-UNIT-NAMES.md。
2. 原版為準，區分 BW 引擎預設、各 SCX 覆寫、SC2 與 Web 設計。無證據即記缺口；已付款部隊不吞兵等 Web 例外須保留，變更由使用者決定。來源見 research/battle_craft-research.md、research/BC-V6-COMBAT-REFERENCE.md、research/BC-NINE-UNITS.md。
3. 小步改良，重要規則與驗收採主責加獨立高推理覆核，不為數量開代理。記採納理由、反證、日期時區、基準提交、玩家版號、模擬格式、來源版本或雜湊及實測；未驗實機或原版須明示。歷史紀錄以有日期旁註補充，不改原文。
4. 分清玩家版號、模擬格式與史料版號（v5-9 為 F7，v6-0 接續，DEV02 為相容路徑）。判定、狀態鍵或事件語義有變必須新格式；無行為改變須以逐步等價驗證，不覆寫舊存檔、重播或已發布 worker。
5. 先核對材料來源、版本、雜湊、授權、處理與去向。模型用 assets/3dgarden/（來源見其 README），不假定雲端有 3d_garden。原圖、完整 Trigger、受限素材、私人連結及 research/local-source/ 不進公開庫；未找到不等於不存在。
## 建置與驗收
6. 建置用 Node.js、npm、Python 3；npm ci、npm run build。修改來源模板，不手改生成檔；v1、v2、v5-2 為歷史快照，根 index.html 手寫。v3 用 v2 HTML 加 garden-layer.js；v4/v5 用 game.js、template.html。發版見 research/RELEASE-STEPS.md。
7. 歷史基準用 .nvmrc 的 Node 20.18.0（隔離驗證，非正式伺服器選型）。npm test 加相關 test:*；Node20 設 NODE_OPTIONS=--experimental-detect-module。Chrome 可用 CHROME 指定，Node20 瀏覽器加 --experimental-websocket。
8. 瀏覽器分開跑 npm run test:browser、npm run test:browser:replay；嚴格比對相同輸入的舊版與當前格式完整狀態、事件及首差步，記引擎與版本。#76 如實回報，不放寬斷言；雲端不等於實體裝置。
9. 發版前讀 research/RELEASE-STEPS.md，驗前後版本、入口、資產、已發布 worker 與新舊模組快取混用；避免新增具名匯入破壞舊入口。只有使用者授權才發布、合併或刪除分支。
