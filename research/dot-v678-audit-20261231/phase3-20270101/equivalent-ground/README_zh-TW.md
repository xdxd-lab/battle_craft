# F79 等價索敵與地面掃掠研究
以正式 F79 5a210bf5866ee7dc105c2c84ca8c7e11dcc1bf9b 固定38模組為基準，沿用上一研究包 enemyblock32_gated-F79-RESEARCH.patch，再分別套本包三個 combined_* patch。完整結果見 report-holdout.md（含獨立留出）。
本批只存新增研究程式／輸出；資料重現使用已存 E05 fixture、Node20.18 及既有 v676 歷史 golden。從恢復根重跑時需保留 new_ground 目錄位置、把腳本輸出改到新目錄避免覆蓋舊收據；性能數字非真機FPS。新自然留出固定 seed20270101/t6000，不挑換seed；929與325兵增益低於A/A噪音，1201與1500較明確，未通過全面改善門檻。未合併正式版。
