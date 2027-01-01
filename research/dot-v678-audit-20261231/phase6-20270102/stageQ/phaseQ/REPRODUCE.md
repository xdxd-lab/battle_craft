# 研究重跑（獨立目錄，勿在遊戲工作樹操作）
需要正式 v6-79 `9e79e3a779573577c837c25bc279733fe95959f6` 放在 current/。inputs.json 列出 38 個模擬模組、fixture 壓縮檔的 SHA256；build_Q.py 先查來源，再在 phase4/ 建候選，並以新檔取代三個檔案以免改到 hardlink 源。保留原版兩份研究 goldens 與 tools/browser.mjs。不含資產或私人錄影。
依 inputs.json 還原 fixtures/：`BattleCraft_F79_E05_等價索敵效能研究.zip` 的 inputs/fixtures、`BattleCraft_自然超高兵量_五方收據.zip` 的 fixtures、`BattleCraft_0101_等價索敵地面碰撞研究.zip` 的 new_ground/holdout-seed20270101.v8.gz。Node20.18.0 放在 runtime/node_modules/node/bin/node。Linux taskset CPU 2/5 跑配置／計時，必要時改成可用的實體核心；記錄更改，不混用不同主機。Chrome 項目另需 headless-shell 159.0.8154.112，系統 Node24 提供 WebSocket。
收據附在包內。重跑請使用新的目錄，在產生資料前移出原 receipts 至不同資料夾，僅保留 fixture-rosters.json 的已核對初始兵力摘要；勿將重跑 append 到已封存的 JSONL。
```sh
mkdir -p phase4/receipts phaseQ/receipts
for x in scratchbox baseboxstats scratchstats; do python3 phaseQ/build_Q.py $x; done
NODE=./runtime/node_modules/node/bin/node
$NODE --experimental-detect-module phase4/strict.mjs scratchbox primary
$NODE --experimental-detect-module phase4/strict.mjs scratchbox holdout
BC_SEALED_OUT=phaseQ/receipts/sealed.jsonl $NODE --experimental-detect-module phaseQ/sealed-ground.mjs phase4/scratchbox
$NODE --experimental-detect-module phaseQ/ground-api.mjs
$NODE --experimental-detect-module phaseQ/paid-fairness.mjs
$NODE --experimental-detect-module phaseQ/oracle.mjs
node phaseQ/run_chrome.mjs
node phaseQ/one-tick-cross-engine.mjs
python3 phaseQ/bench.py
python3 phaseQ/alloc.py
python3 phaseQ/summary.py --final
python3 phaseQ/chart.py
```
計時與配置原研究在同主機不同 vCPU 上交錯；CPU 量與牆鐘、慢模擬步、WebGL 顯示幀不可互換。不同引擎一律分開驗證。歷史 43 組比終態/事件/標記，14 組比封存終局摘要，與現版逐步門檻不同。

可選來源歸屬診斷：兩局各一次 V8 配置樣本（頻率每約 16 KiB，列入之後被回收者）。以下不是計時回合，也不以樣本重做正式配置結論；主結論採三對 V8 GC trace 與邏輯建構次數。
```sh
for n in 1500 1201; do
 BC_RECEIPTS=phase4/receipts $NODE --experimental-detect-module phase4/probe.mjs current $n heap 0 120
 BC_RECEIPTS=phaseQ/receipts $NODE --experimental-detect-module phase4/probe.mjs phase4/scratchbox $n heap 0 120
done
python3 phaseQ/heap_scope.py
```
為避免分散私人環境資料，封存表格不附 heapprofile 原始本機模組路徑；上述命令可重建。核心配置測量的 .log.gz 留私有證據包。
