# v6-79（A）與 Q（B）研究候選固定負載 A/B
此工具獨立於正式遊戲，未部署或變更規則。正式來源 9e79e3a779573577c837c25bc279733fe95959f6，Q 重用戰鬥步內部工作空間，patch SHA256 d5d687efe622d8ebca711006a32142c08a62f840c751a5026e7eb40ec3139076。
A worker SHA256 12d0d65de396bdd313452f101e386bc6d91bbb83606236ff456dd04c94bea716（esbuild0.24.0重建原始逐位元一致）；Q B worker SHA256 9b03d2ae6d304ff0356adc48e18a74f1d8f15d2b54bfd48d8c1762b56cc7ce94。
**不推薦直接正式發版。** 五場各3對配置研究全部下降，但CPU沒有證明全面加速；1,201兵混編雲端CPU慢7.8%，P95 68.4→96.2ms。此工具提供固定負載下的實機探索，Q 不是正式新版。
下載 BattleCraft_679_vs_Q_研究診斷.html 後直接由瀏覽器開檔，無音樂、無網路；選929／1201／1500／325兵固定起點，先1輪，正式比較3或6輪；保持相同裝置、方向、電源、前景。四局及首步操作與前A/B v1完全相同。A1/B/A2輪轉，所有臂預驗逐步全state/有序events；觀測平均、P95/P99、A/A噪音、欠步。Canvas輕量畫面不等於正式3D FPS，瀏覽器 step 只量 wall；CPU 使用量要用附Node CLI。
本地自選F79記錄不傳送、無外部請求，需匹配原摘要；匯出派生收據含seed、摘要、UA，請留意分享用途。
重建：在隔離source的正式9e79e3a 38個sim模組加 verify-record.mjs/verify-record-worker.mjs 及依賴，先以 esbuild0.24.0 --bundle --format=esm --minify 重建 A，套 Q patch 再建 B。參閱原AB v1 README_zh-TW.md；將兩bundle命名與路徑對應 build_ab_Q.mjs、4 fixture 放在相同目錄架構。node build_ab_Q.mjs <bc_perf_next> template-Q-release.html <新輸出.html>。

兩份worker使用真Node20.18.0 worker_threads API，4格式（F18/F67/F78/F79）各901步、3拒例完全一致；四個固定快照120步各逐步 state/有序events 精確一致，共480步3123筆事件。最終HTML SHA256 fcbdd1a7517bc52e8d173116fcff9981216bc417b3047f8a92a9c1dcb4de7b29；worker receipt 以先前僅標籤不同的 HTML執行，兩者 payload SHA256 a405800dd683f46b85665b67c63b759bc8baaf4cee5477e473bf3f61b05be9be 相同。
Chrome 159.0.8154.112 Linux headless，390×844 file://，四快照480步3,123有序事件逐步完全一致；325 micro、929真rAF三臂（皆120步無欠步），新schema/複製首行、合成本地960步紀錄重建及取消通過。0 JS錯誤、0資源請求；A/A噪音偏高，不能解讀為實機效能。收據 q-independent-qa.json。
