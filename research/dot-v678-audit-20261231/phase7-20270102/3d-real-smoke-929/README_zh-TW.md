# 929 兵真3D固定快照短控制（325 smoke附錄）
正式 v6-78 b104c93／v6-79 9e79e3a，Chrome159 Linux SwiftShader 軟體 WebGL2，800×600 DPR1，std earth、W固定視角。沿用 325 smoke 的exact source roots、非音樂白名單、CSP、兩隔離127.0.0.1 ports及30 warm rAF。
- A/B與A重載ready gate：121 state SHA、120 event SHA、766有序事件、101個真共同載入資源＋3 exact sim pin，所有比對通過。929兵全drawn、830 draw calls、1288630 triangles。
- 兩 render-only 均三幀、0步；兩 combined 均一幀、1步10事件、同末摘要6a3a76d2，851 calls／1292206 triangles／929兵。四capture valid及JSON匯出均通過；累計325與929共8種capture valid。0 deny/errors。
- **不是效能比較**：SwiftShader軟體渲染短控制沒有有效FPS；combined欠步A40.745／B6.11，單幀且不是手機GPU結果。日後需同機同瀏覽器實GPU、足夠暖機與3/6輪A/A對照再計效能。
- B畫面另外私存供目視，無素材或真私人記錄公開、未部署、正式main unchanged。
重跑：`node real-smoke.mjs LABA LABB FIXTURE.v8.gz CHROME159 tools/browser.mjs verify_render_manifest.mjs 929 800 600`（Node24含WS）。依325研究README與source-manifest建兩獨立根，合成fixture SHA見收據；source roots不載音樂或商業素材。收據保留完整manifest、ready/strong seals、captures與HTTP統計。
