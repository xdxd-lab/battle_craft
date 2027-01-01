# 正式 v6-79（A）與原 W（B）研究候選固定負載 A/B
此工具只供獨立研究與實機探索，不改正式遊戲。基準 9e79e3a779573577c837c25bc279733fe95959f6；W 是前次障礙物重驗（不是G4或Q），patch SHA256 f7863a8f41c39fe3b194f3f135d32c387cfdb96f9af1c250585a4bd3b2bb61b2。
A worker SHA256 12d0d65de396bdd313452f101e386bc6d91bbb83606236ff456dd04c94bea716（esbuild0.24.0重建正式逐位元一致）；W B worker SHA256 8247fe82941e2a6dde1348004b98567ee1767bce3856e7e110c1c12502c2bfd9。
**不推薦直接正式發版。** 雲端自然1500兵Williams配對 CPU中位省11.0%、4/4勝組，同碼A/A差6.7%；其他負載不穩定，尚無實機3D FPS證據。四格G4反證另存，未混入此工具。
下載 BattleCraft_679_vs_W_研究診斷.html 直接用瀏覽器開檔。固定929／1201／1500／325四個相同起點（與Q及v1診斷共用快照與首步命令），選1輪驗功能、3或6輪測探索，保持同裝置、方向、電源、前景。A1/B/A2輪轉，預驗逐步完整state、ordered events，欠步不同時不混算step成本。Canvas輕量 rAF不是正式3D FPS；瀏覽器量wall，CPU用附Node CLI；噪音过大不作結論。
本地自選F79紀錄只留本頁，需匹配原摘要；匯出派生收據含seed、摘要、UA，分享前留意。無音樂、無外部請求。
重建：於正式9e79e3a 38個sim模組加verify-record及其worker依賴，執行 esbuild0.24.0 --bundle --format=esm --minify 得A，再套原W witness-RESEARCH.patch得B。沿用原AB v1的目錄/快照，依 build_ab_W.mjs 的路徑放2 bundles。node build_ab_W.mjs <bc_perf_next> template-W-release.html <新輸出.html>。
Node20.18真worker API，F18/F79各901步2正例及2拒例回覆一致，4固定快照及Chrome功能由獨立QA驗收。最終HTML SHA256 7875c3236fc33845b72e0ddd2b0bf25617f364b5c9636e6ea110cb9a295b76c4。
Chrome159/Linux headless 390×844 file:// 與 Node20 各四起點480步、3,123有序events逐步完全相等；低載325 micro三臂、JSON匯出schema/複製首行、取消流程通過；0外部資源請求／0 JS errors，無版面溢出。未跑高壓計時；325單輪表觀-32.8%不是效能結論，勿取代實機FPS。收據 w-independent-qa.json。
