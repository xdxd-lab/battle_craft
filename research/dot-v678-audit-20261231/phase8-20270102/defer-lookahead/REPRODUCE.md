# 重跑 D：只延後未讀的移動探路

這是獨立的純模擬研究包，不是遊戲版本或實機 FPS 測驗。工作根目錄內附官方 9e79e3a 的 38 個不含音樂的 ESM 依賴、三筆非玩家的封存合成/合法測試狀態、歷史回歸資料。不得與前一輪 W 快取直接相加：此證明依賴正式版 `blocked` 對遊戲狀態無副作用。

1. 將本 ZIP 解到新目錄。保留 `receipts/` 原始結果不更動。
2. 安裝 Python 3、Node.js 24.24.0。用 `python3 prepare.py && node decode-fixtures.mjs` 建立候選、插樁、反例與 JSON 狀態。每筆狀態依 gzip 和 JSON SHA256 驗證，Node 的 JSON 往返也必須逐項一致。
3. `node strict.mjs && node edge.mjs`。三場各 120 步逐步對比狀態全部自有欄位、有序事件及付款守恆；邊界控制額外驗證只在真正會使用時探路。用 `BC_SEALED_OUT=historical.jsonl node stageA/phase4/history/sealed-ground.mjs candidate` 跑 57 筆既有封存回歸。勿重用前次不完整的結果目錄。
4. 如有官方 Chrome for Testing 159.0.8154.112 Headless Shell，指定 `CHROME=/path/to/chrome-headless-shell node run_browser.mjs`（可固定 CPU 親和性，這次 Linux 核心 5）。`python3 summarize.py` 列出配對百分比、中位耗時與尾延遲。用 HTTP 只聆聽本機，除釘選的 sim 模組及合成狀態外不載入遊戲素材。3 筆瀏覽器狀態各 120 步再次逐步比對，再各跑 6 個獨立的 A1/D/A2 順序排列；每一臂各開新程序，先暖 100 步，再從同一起點計時 120 步，逐步核對人數／事件數、終點核對全狀態 SHA256。不是 3D 繪圖或正式站部署。
5. `source-blobs.json` 是 Git blob ID；`SHA256SUMS` 是此次壓縮包內各檔雜湊。不含使用者私人戰局或玩家暫存附件。
