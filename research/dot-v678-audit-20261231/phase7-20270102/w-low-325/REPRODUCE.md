# 獨立低兵量重跑
本包只含生成的325兵研究，不包括玩家私有真局。正式固定源9e79e3a放 current/；依封存 stageA/inputs.json 與 witness-RESEARCH.patch 使用 w_holdout/prepare.py 重建 W，先核38檔SHA。fixture gzip 及SHA見 inputs.json；使用相同AI研究快照，不要私下調兵數。
在新目錄準備 fixtures/holdout-seed20270101.v8.gz、Chrome headless-shell159.0.8154.112、Node20.18及系統Node24。留存本包收據，重跑使用空receipts。
```sh
python3 w_holdout/prepare.py
NODE=./runtime/node_modules/node/bin/node
$NODE --experimental-detect-module w_low_guard/prepare_fixture.mjs
taskset -c 0-3 node w_low_guard/run.mjs
python3 w_low_guard/summarize.py
```
本研究不改正式版本、不部署。計時為純模擬而非正式3D或終端FPS。
