# W 兩案獨立留出 Chrome 純模擬
W 原前次障礙物重算研究，不含 Q、G4；正式 A=9e79e3a，研究 B。原 W HTML SHA256 7875c3236fc33845b72e0ddd2b0bf25617f364b5c9636e6ea110cb9a295b76c4。Chrome159/Linux headless，CPU0-3 親和，390×844 file://；兩案分開啟動新 browser，暖100步後重設快照，120步/臂，A1/B/A2 3輪各9臂。
- 新全合法混編800兵（seed20270105）：配對中位 step wall 增益17.43%，同碼A/A2.77%，3/3同向；各臂608個有序事件、終摘要 cbb80e43 一致。
- 封存全合法全地面912兵（priorLegal900；不是本輪新生成）：17.79%，A/A1.58%，3/3同向；各臂825有序事件、終摘要 b4ddadb5 一致。
兩組獨立瀏覽器逐步等價驗證共240步1,433事件，所有臂維持各自精確終值；這是純模擬瀏覽器壁鐘，不是 CPU 用量、真 rAF 或手機3D FPS，不能與 Node20 CPU百分比混算。正式版未變，未公布私人用戶對局。
重跑：probe.mjs 在含 bc_phase7 資料夾的工作目錄啟動，使用 StageB 的 selected.json/兩fixture（需 SHA 一致）及原獨立W HTML、Chrome、tools/browser.mjs。原始收據 SHA256 54a6ffd5eb9d8ad66968a6700b643b657ba44aaf789cfbe904ed13c08d5ff58c，程式 SHA256 7e646a57b4a4ff225a986921c77889a741269c9c952884f886bd87255d79e2b6。
