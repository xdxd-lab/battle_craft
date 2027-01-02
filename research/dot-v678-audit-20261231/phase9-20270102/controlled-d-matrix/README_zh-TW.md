# 十字對衝：隊伍比例、空陸與接敵狀態的隔離實驗
本包不改正式遊戲。開 `RESULTS_zh-TW.md` 看結論與界線、`results/summary.csv` 看每組摘要；四格圖為實際座標。原始逐步計數與計時在 `results/`。正式版 9e79e3a，D 只延後用不到的地面前方探測。無私人重播、音樂或遊戲美術。
1. 在新目錄解壓、先驗 `sha256sum -c SHA256SUMS`。所有命令均於解壓根目錄執行。重跑請先把既有 `results` 改名保存，建立空白 `results`；切勿把新舊 JSONL 疊在一起。
2. `(cd dep && python3 prepare.py && python3 make_costs.py)`；`node kit/make.mjs && node kit/strict.mjs`。需要 Node 24.24、Python 3。種子、72 格及驗證規則見 `kit/LOCK.md`。
3. 設 `CHROME` 為 Chrome for Testing 159.0.8154.112 的 headless-shell 絕對路徑，執行 `taskset -c 5 node kit/browser.mjs`。允許本機回圈 HTTP，不需要連外。每個格次一個全新瀏覽器，三臂分開建立 Worker。
4. `python3 kit/holdout-prepare.py && node kit/holdout-make.mjs && node kit/holdout-strict.mjs`；主測完再跑 `taskset -c 5 node kit/holdout-browser.mjs`。確認試驗每一臂都重開瀏覽器，比對兩個額外種子及全空軍負對照。
5. `python3 kit/summarize.py && python3 kit/report.py` 產出數表；`python3 kit/figure.py` 可重畫實際分布圖（需 Pillow、Noto Sans CJK）。
兩個陣形名稱是起始敵我空間配置，不等於所有部隊全程行軍／全程攻擊；兵量是起始量，逐步實際兵數另存。這是純模擬步時，不是手機／Mac 3D FPS。
補充核對：主矩陣及保留組嚴格驗證後，另跑 `python3 kit/check-saved.py && node kit/check-saved.mjs`；直接量 D 的查格、讀格與幾何次數，對比正式版實際可略過的部分。
