# 重跑
Node20.18.0；Linux CPU親和性可因硬體調整。將正式 pin 的模組/兩份 golden 放 current/，封存的 v8.gz 放 fixtures/（檔名與 SHA 在 inputs.json），原合成/AI fixture 可分別從「BattleCraft_F79_E05_等價索敵效能研究.zip」的 inputs/fixtures、「BattleCraft_自然超高兵量_五方收據.zip」的 fixtures、及「BattleCraft_0101_等價索敵地面碰撞研究.zip」的 new_ground/holdout-seed20270101.v8.gz 還原。本包 phase4/ 位於同層。勿直接在正式工作樹執行。prepare 使用獨立測試目錄，未更動的檔案以硬連結共享，不要直接改寫硬連結指向的檔案。
```sh
python3 phase4/build.py cols
python3 phase4/build.py count
python3 phase4/witness.py witness
python3 phase4/witness.py witnessstats
NODE=./runtime/node_modules/node/bin/node
$NODE --experimental-detect-module phase4/probe.mjs current 1500 profile 0 120
$NODE --experimental-detect-module phase4/strict.mjs witness primary
$NODE --experimental-detect-module phase4/strict.mjs witness holdout
python3 phase4/run_order.py  # 固定順序敏感度，4個重複
python3 phase4/run_williams.py
python3 phase4/summarize.py --save
python3 phase4/summarize.py --save --williams
python3 phase4/report_stage.py
```
使用乾淨 receipts 與 history 輸出檔以免重複附加。歷史測試命令見 phase4/history/README.md。額外的 GC 累計位元組用 V8 trace（並非同時佔用記憶體）；heap 採樣則是估算。所有逐步牆鐘陣列單位是毫秒（早期 JSON 名 wallUs，後續改為 stepMs），GC duration 亦為 ms。Chrome／手機渲染不在本包。
