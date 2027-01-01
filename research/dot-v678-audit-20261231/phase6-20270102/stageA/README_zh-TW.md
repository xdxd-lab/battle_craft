# BattleCraft F79 高兵量效能研究：v679-stageA-complete
隔離對照基準正式 v6-79 `9e79e3a7`。不修改或發布正式遊戲。真 Node 20.18.0/Linux 模擬步（非手機 FPS）；原始樣本與命令見 phase4。輸入與 38 個正式模組均驗來源；不附原始遊玩紀錄或商業資產。
W 重驗先前的障礙物；C 是同一格子的欄索引。都不改選敵、掃掠幾何、結算及存檔格式。1500 自然局 W 減少 57.24% 格搜尋、31.04% 精確幾何檢查，不是節省等比例時間。地面佔位含子部件共 52.95% self samples。
逐步完整狀態和所有有序 events：{"cols": {"steps": 1960, "events": 10708, "transient": 9514}, "witness": {"steps": 1960, "events": 10708, "transient": 9514}}。舊 golden 通過數：{"phase4/cols": 57, "current": 57, "phase4/witness": 57}；前43組含完整終態/紀錄/marks SHA，餘14組僅 final digest。72組合成 API、付費守恆另見 history。
獨立進程 A 與 D 同版、W 與 C 為候選；同版雜訊與高負載尾端要分開看。階段性結果只使用四臂完整的配對區塊；不得將 CPU 步時、V8 分配或慢模擬步稱為硬體 FPS／慢顯示幀／欠步。
