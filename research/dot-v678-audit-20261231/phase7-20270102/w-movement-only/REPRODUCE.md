# 研究重跑（不得直接發布）
正式9e79e3a放 current/，保留兩份歷史golden。stageA的 inputs.json、witness-RESEARCH.patch 及 w_holdout/prepare.py 重建 exact 38個W源；w_movement/prepare.py 構建39個W-M源（多一份完全 stock placement module）。M_from_W_RESEARCH.patch 只供隔離研究比對。勿把重複的placement模組當成推薦生產碼。
三份封存生成/AI V8 fixture已附，與 StageA SHA 一致（不是玩家私人紀錄）；Node20.18與系統Node24、Chrome159.0.8154.112，CPU親和性如需修改請如實標記。新空目錄留存原receipts不要append覆蓋，先建 w_movement/{receipts,inputs}；流程：
```sh
python3 w_holdout/prepare.py
python3 w_movement/prepare.py
NODE=./runtime/node_modules/node/bin/node
$NODE --experimental-detect-module w_movement/prepare_inputs.mjs
$NODE --experimental-detect-module w_movement/strict.mjs
BC_SEALED_OUT=w_movement/receipts/historical-M.jsonl $NODE --experimental-detect-module stageA/phase4/history/sealed-ground.mjs w_movement/M-source
python3 w_movement/stats_prepare.py
$NODE --experimental-detect-module w_movement/stats.mjs
taskset -c 0-3 node w_movement/run_chrome.mjs
python3 w_movement/summarize.py
```
測量只純模擬；不部署、不對外聲稱手機FPS，不調舊門檻。
