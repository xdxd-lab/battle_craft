# BattleCraft 正式 3D 隔離量測方案（研究，未發版）
## 已核實來源
v6-78/b104c93 與 v6-79/9e79e3a 共用呈現層 main.js，SHA256 b9fe2b1493654d3db941239e803d9333b6589036b22df55ca697b787a1601acf。正式 frame() 是真正 requestAnimationFrame；F79 matchClock 採 30Hz、每幀最多12步/10ms預算（至少一步），不可用 Canvas 診斷台的8步上限冒充。tick() 另有位置 Map、事件/特效與 gait 更新；draw() CPU 實例矩陣、血條、投射體、場景準備，最後才 renderer.render。
## 最小 telemetry hook
- patch_3d_lab.mjs 對精確 main.js/HTML SHA 且各錨點唯一才生成三個新檔，製作 labA 與 labB 複本，不覆寫正式頁、Worker、main.js。保留原 scheduler/step/render 呼叫、現行模型及 UI；兩邊皆鎖音樂音效 off 並移除 music-data/web-music import、tracks 空陣列，不取得受限音樂。
- perf-telemetry-lab.mjs 只在 capture 活躍時記時間：S.step；tick 前處理；tick 事件和呈現後處理；clock/HUD 殘餘（扣除上述三段）；draw 準備；renderer.render CPU 呼叫壁鐘；dossier； callback 其他。分母是實際 rAF callback 主執行緒 wall duration 合計，這些互斥段相加等於分母，**不是硬體 CPU 使用率**。另外列實際 rAF gap FPS/P95/P99/慢幀、steps、debt、draw call、triangles、drawn units、畫質、DPR、portraitAtlas/Warbringer降階、視角與surface busy。
- WebGL2 若支援 EXT_disjoint_timer_query_webgl2，gpuEvery=8 時非同步抽樣主 renderer.render 的 GPU 執行時間。查 query available 才讀，最多8待取回，不 gl.finish；disjoint、context lost、未完成、無extension有明確計數，不把 GPU ms 加到 CPU wall，未涵蓋 dossier 額外 GPU。
## 實際 3D 受控方案
1. 在使用者授權的兩份本地版本/隔離host目錄 labA、labB 固定各自 commit 的全部模組、vendor 和可用非音樂資產（各獨立 URL 根與cache，不用共享 Pages module）。patch 生成的三檔放各自 dev02-four-seats/；不需下載或轉發任何音樂。不能取得合法3D資產時標記未驗。
2. 下一階段添加 lab-only fixture loader：以原 start() 建場景/UI，再完整 structuredClone F79固定快照，核 initialDigest；bots、後續 commands 原封，阻止人為輸入、非正式匯出。清理 UI-only maps/effects，固定 camera/quality/bars/log、DPR/viewport、surface，兩臂一致。快照不含原視覺特效歷史，故須標「固定快照重新初始化」，不可宣稱重現歷史每幀畫面。
3. 測三條：sim-only（已交獨立A/B HTML/Node CLI）；render-only（同一已載快照、暫停，原3D場景與相同鏡頭、不執行 sim），combined（用原 matchClock 真 rAF，固定指令/時間窗）；兩套 A1/B/A2三輪交錯，固定電源/裝置/方向，暖shader及100 sim步在獨立clone後才計時。若兩臂欠步不同，總FPS/debt仍可比負載承載；step成本以同一固定前綴與sim-only校核，不把不等量前綴混算。
4. 同時做固定畫質/同一自適應狀態的受控pass，以及保留原戰場自適應策略的端到端pass；WarbringerArtBudget、portraitAtlas、機型縮放會改畫量，須留下每幀 drawn/calls/triangles，若不同不可把差全歸CPU優化。空跑實測rAF參照，不用 __step 人造FPS。
5. 驗收：先以相同快照/指令在兩套真正renderer環境做全state/ordered events等價；在 capture off/on 探針控制同一前綴，量探針額外開銷；GPU query 關/開各做A/A，手機長時間熱降速不可與另一場混算。至少929/1201/1500負載加325參照。需要實機才回實機3D FPS。
## 現時可重跑
- node patch_3d_lab.mjs /local/commit/dev02-four-seats/main.js /local/commit/dev02-four-seats/battle_craft-v6-78.html 78 perf-telemetry-lab.mjs /new/labA_payload
- 79 同理。獨立 copy tree 搭配合法非音樂資產後，工程可用 window.__bc3dPerf.start({frames:600,gpuEvery:0}); status(); receipt(); stop()（皆在 __bc3dPerf 物件）以及 download()。手機友善觸控控制/fixture loader 尚未實作，這不是可直接遊玩的完整包。
## 本次證據
- 精確原 main.js 注入成功，生成 118745B，SHA256 8c6e04d8916f0817cfb6d3c4296b0d998ab0d2013fc039c7fff352e60e64f6bb，Node語法檢查通過。兩HTML各104 import-map keys，原音樂2映射移除，主入口只換 lab file。沒有下載音樂或正式3D資產。
- fake-clock/fake-GL 單元測試：三步17事件，46.5ms callback互斥相加精確相等/100%，12ms純sim；非同步GPU讀取、不支援/disjoint/unresolved、visibility-hidden、取消半幀計數皆通過。**46.5ms 和 GPU 2.5ms 是測試用捏造時鐘，不是 BattleCraft 量測。** 真3D頁/手機GPU尚未驗。
