# 重跑（研究專用）
使用 Node20.18.0、Python3、Linux taskset。從正式固定 commit 9e79e3a779573577c837c25bc279733fe95959f6 取 current/ 及兩份封存 golden。把包內 stageA/ 放平行目錄；w_holdout/prepare.py 先驗38個模組及舊 W patch SHA，再複製三個變更至獨立 W 源。不要改正式生產樹。
包內 w_holdout/receipts/selected.json 固定兩份 fixture 檔名和 SHA；私有包附相應的 AI/合法遊戲 fixture（非真人遊玩記錄）；若只取得公開小收據，可按 discovery/extend 及選取規則重建。源快照、所有程式和原始位元組 manifest 均可核對。
已封存收據須保留。重跑請在另一個新目錄，另建乾淨的 receipts，再恢復 selected.json（不需要重選）與本輪已凍結入參。Node binary 放 runtime/node_modules/node/bin/node；如環境不同記錄實際版本及CPU親和性。CPU 5 被用作主要計時，不將別的機器雜在一起。
```sh
python3 w_holdout/prepare.py
NODE=./runtime/node_modules/node/bin/node
BC_SEALED_OUT=w_holdout/receipts/historical-W.jsonl $NODE --experimental-detect-module stageA/phase4/history/sealed-ground.mjs w_holdout/W-source
$NODE --experimental-detect-module w_holdout/roster.mjs
$NODE --experimental-detect-module w_holdout/strict.mjs
python3 w_holdout/workcount_prepare.py
$NODE --experimental-detect-module w_holdout/workcount.mjs
python3 w_holdout/bench.py
python3 w_holdout/summarize.py --final
python3 w_holdout/chart.py
```
要重建自然／合法前綴而非使用已凍結的 fixture 時：先根據 protocol.md 原序跑 discover.mjs；22k失敗收據留存，再按 extension.md 生成 legal fallback 及 seed02/03 的35k延伸；最後才跑 select.mjs。自然擴選不看候選時間。legal prefix可另用 verify_legal_prefix.mjs 驗官方格式和整局逐步等價。
