# F79 正式 3D 固定快照 Lab v2（研究候選，非正式版）
在前一最小 telemetry v1 上新增固定場景 loader。A＝v6-78 b104c93、B＝v6-79 9e79e3a。main.js 共同 pin、三份不同 sim modules 各自獨立精確 SHA。**沒有取得完整合法3D資產，未跑真實3D renderer／手機GPU。** 本次驗的是生成碼、模擬核心、manifest 與假render控制流程。
## 建置／隔離
1. 使用擁有合法非音樂資產的本地版本樹 labA、labB，兩個獨立URL根（不共享 Pages 模組）。先用 v1 的 patch_3d_lab.mjs 針對兩版本 original main.js/HTML 生成 v1 payload；再用：
   node patch_3d_fixed_lab.mjs <v1 main.perf-lab.mjs> <v1 lab.html> 78 <perf-telemetry-v2.mjs> <perf-fixed-scenario-lab.mjs> <fixed-addon.js> <new payload dir>
   B 同理 79。把4新增檔放兩隔離樹 dev02-four-seats/，不覆寫任何正式檔。Lab 已去 music-data/web-music import、空音樂列表，禁音效音樂，固定起點也禁正式重播匯出。
2. 在本地列出**所有**實際載入的共用非音樂模組／資產相對路徑 TXT（包含 main.perf-lab、perf-telemetry、perf-fixed-scenario；3變動 sim 模組另核 pin）。node verify_render_manifest.mjs <labA root> <labB root> <paths.txt> 輸出逐字 manifest SHA 與3模組 pin；只讀明列路徑、拒絕越界與音樂/音頻。初次可先讀 warm ready resources 補 manifest，但真正計時前必須兩樹全覆蓋。同一localhost server可用 /labA/、/labB/ 各自根，不用同一 URL 下的query猜隔離。
3. 開各新分頁 lab HTML，固定 #orbit=earth&quality=std、相同顯示器/viewport/DPR。從 A/B HTML 的 payload 取 fixture（929、1201、1500、325），透過工程API __bc3dPerfFixed.load(fixture,{assetManifestSHA:實際manifest.sha256,seat:'W',view:'seat:W',quality:'std',overview:false,gait:'full',orbit:'earth',prefixSteps:300,warmFrames:90})。先驗原起點 digest、clone exact、各引擎同一指令前綴的逐步 state/event 強SHA（JSON順序＋undefined/hole/−0/非有限/alias路徑），不改正式格式。
4. Loader 用原 start() 初始化場景、立即換完整固定快照、保留 bots/指令，暫停後開 shader warm；不執行正式對局 step。預先跑獨立 clone 的 sim prefix 供暖機。需地表tier、orbit locked且已載、high props 就緒才 compileAsync/compile 及90實際rAF暖shader。暖機後digest/時鐘不變；畫完整兵數。若資產缺失、SHA不支援、音樂請求、分頁隐藏即拒。快照缺原歷史FX，這是重新初始化同一狀態，不是原對局畫面逐幀回放。
5. Save 兩個 load() ready JSON。用 verify_render_manifest.mjs 的 compareReady(A,B,manifest,rootA,rootB,simPins) gate：兩URL根不重疊；3 sim pins正確；共用lab與渲染資產manifest全覆蓋；strong step seals逐項同；起點3D鏡頭矩陣、材質、quality、LOD、viewport、DPR、布林UI、初始draw calls/triangles/實際drawn兵量吻合，資源列表正規化一致，無外部resource。manifest需由本地真實位元驗證，loader 只記宣告SHA，未自動證明位元。
## 受控測量
- 每臂新頁並重載同一fixture，A1/B/A2交錯3或6輪；先固定視覺full/static（portraitAtlas仍為原策略），orbit固定畫面，再另做原adaptive LOD/背景漂移 pass。視角、UI、速度、DPR、畫布在測窗不得變。手動輸入不進固定測試指令；暫停/隐藏/資產變更記無效。
- __bc3dPerfFixed.start({mode:'render-only',durationMs:6000,gpuEvery:0})；同一固定快照原3D畫面、sim0步。另 mode:'combined' 用原30Hz、12步/10ms matchClock 真rAF；照原指令前綴、捕捉欠步及frame gaps，量到實際完成步末摘要/有序事件數對已驗證前綴。Shader/load/預驗全部在開始計時前。
- status() 查進度，receipt() 取完整資料，download() 存本地。實際window固定wall time/time-limit，前綴長短不同只比FPS/debt/載荷不混算step成本；若缺步或原自適應改LOD須如實記錄，保留draw calls/triangles/畫出兵數。render-only 及 sim-only（既交獨立AB HTML/Node CLI）為分段對照，不等於從端到端FPS簡單相減。
- phase ratio 是callback主執行緒wall占比，不是硬體CPU%；GPU可用才異步抽樣（no gl.finish），不得相加。真機仍需量測探針off/on、GPU query off/on A/A噪音，正式3D FPS與Canvas2D分開。
## 實作局部驗收（本次）
- 確切 pinned v1 lab 生成 v2 main SHA256 d75b54d20cf6e9f77069c6abe5482d873ba429dc9b13a860a25ff22f13bdac95，132474B，Node syntax pass，仍單一S.step路徑；78 lab HTML a8f403672b41a33f5cf1c629dfdb7dad031adbfdd7d2ca12a4e9e1769bccb67b、79 3337457da215adc6490dcf8516cf7f192c1db076bfda81c1380543d1405639a7，各104 import-map keys、無web-music、無正式record-ui。
- 真Node20 exact兩Worker：325/929各120步、824/766有序events，逐步242 state seal、240 event seal全部相同；末 ece34a56 / 7a90c9f4。Seal能區分−0、undefined、hole、NaN/Infinity、alias、null prototype，reject非支援物件/cycle。命令同tick順序及失敗條件測試通過。
- 真檔案 sample 4共用render/clock模組SHA一致（3d205976…），3改動sim exact pin確認。不是完整render asset manifest。合成 ready gate錯誤9項（相機、圖量、前綴、manifest、外部resource、根重疊等）均拒。
- 假renderer/clock loader test：warm/compile/manifest gate、combined固定命令前綴、render-only零步、wrong rate/partial draw/canvas改變/visibility-hidden/asset failed/music阻止都通過。fake 時鐘與4 calls/100 triangles只是fixture，不作FPS數字。真正 WebGL runtime、真資產 readiness、mobile UI/裝置效能尚未驗；**不發布正式遊戲。**

補充：325兵120步的直接 baseline/current source 兩隔離URL與兩正式 worker bundle，共四臂正好 824 個有序事件，121 state / 120 event 強SHA全部一致；終摘要 ece34a56、終state seal ba119678d07ec3bbf3a8c73b9063fe1aa2ac942999f78f594638f4ef91ddb720。這是純模擬，不是真3D。另由 Luna 使用 Node20.18.0 獨立重跑本包三個QA，收據見 qa-*-receipt.json。
