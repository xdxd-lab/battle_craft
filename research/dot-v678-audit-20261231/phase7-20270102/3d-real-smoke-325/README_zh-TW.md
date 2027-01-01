# 正式 v6-78／v6-79 真 3D 固定快照 smoke（研究）
正式 pin b104c93 / 9e79e3a，Chrome159 Linux SwiftShader 軟體 WebGL2，800×600 DPR1，標準畫質 earth，固定 W 視角。不是 GPU 裝置、手機 FPS 或效能比較。
- 兩獨立 localhost root 的正式 3D renderer，101共同實際資源逐位相同、3模擬模組 exact pin，120步逐步強SHA（121 state／120 event）、824有序事件完全相等。A再重載 gate 也通過。325兵全部繪製，997 draw calls、833506 triangles；相機、LOD、視覺及資源覆蓋全一致。
- 四種實際 capture 都 valid 且 JSON 匯出：A render-only 2幀0步，combined 2幀3步10事件；B render-only 5幀0步，combined 3幀8步31事件，各自完成前綴摘要一致。短窗、欠步且前綴不同，**不可由幀數或步數推論加速**。
- 本地 HTTP 白名單及 CSP media-src none，沒有外部資源／音樂／商業素材。只取得 repo 明確 CC0 Poly Haven 3張與原創earth 2圖、MIT Three.js及必要程式，沒有 GLB。首次 CSS HTTP 白名單漏項拒絕計時，補現有兩pin相同合法CSS後重跑成功。收據為成功輪。
- 未改正式版、不部署、不含私人對局或素材本體。源碼 identity manifest 列112共同檔案（含未用的授權/代碼），capture manifest 與實際載入覆蓋另在收據；相異3模組獨立驗。
## 重跑
依舊研究 3D telemetry v1 與 fixed loader v2 README 建兩隔離 root。生成 v1/v2 lab payload 後，兩份 main.perf-lab.mjs 將唯一 music-tracks 具名 import 替換為 `const PHASE_NAMES={},MUSIC_CREDITS=[],CREDIT_LINKS=[],battleDue=()=>false; // diagnostic no music`，HTML移除 music-tracks import-map key，保留其餘 renderer。prepare_roots.py 只從 exact pin tree / local sparse checkout 按 blob hash 和列示路徑還原必要檔（原HTML需提前取得 pinned/ 的兩份）。禁止取音樂、商業資產。兩根完成後用 real-smoke.mjs（參數見腳本首行），提供合成325快照、Chrome159、原 tools/browser.mjs、verify_render_manifest.mjs；不使用真私人紀錄。必要快照以 receipt fixture SHA 核對。
