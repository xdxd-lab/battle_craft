# 掠奪者地面行軍：獨立繪圖 A/B

比較 v6-67（靜態）對 v6-68 候選行軍著色器的**單位本體渲染**；非整局遊戲 FPS、非手機實測。兩端實際使用各自的 commercialGeometry、commercialMaterials、ground-motion-art。

環境：Linux x86_64、Headless Chrome 158.0.8127.0、ANGLE Vulkan SwiftShader (Subzero)，384×256，固定繪圖解析度。標準和高是商用本體模型，非整場畫質切換，無地板、陰影、UI、音效或戰鬥模擬；為了可見性，依人數改鏡頭尺度。12 隻=同一席，60/120=四席。每幀實際渲染後 gl.readPixels 取一個像素同步，所以毫秒**包含軟體後端與同步的雜訊**。不可轉換成玩家 FPS。

A/B 配置重設姿勢，預暖，再 ABBA、BAAB；每個版本/條件 24 個有計時的畫格（4個區塊、每個6幀），每個區塊首幀不計。讀回整畫面僅用於視覺等價，排除在計時之外。腳本每測試格更新姿勢；遊戲穩定靜止時實際還會略過姿勢物件配置。這裡不量生兵、索敵、炮口、碰撞及全場陰影。

|隻數|畫質|移動中 P50，舊→新 (ms)|候選較慢的相鄰區塊對|靜止差異像素|移動差異像素|每幀 draw calls（兩版相同）|每幀 triangles（兩版相同）|
|---:|---|---:|---:|---:|---:|---:|---:|
|12|std|13.5 → 16.3|3/4|0|10,969|5|20,112|
|12|high|9.0 → 8.2|2/4|0|11,242|5|30,912|
|60|std|99.9 → 102.7|2/4|0|16,505|20|100,560|
|60|high|78.5 → 73.2|0/4|0|17,009|20|154,560|
|120|std|103.5 → 158.6|4/4|0|14,693|20|201,120|
|120|high|417.5 → 339.1|1/4|0|15,435|20|309,120|

基線程式的 ground-motion-art.js SHA-256 為 2c92d7307047e475b6ad8ee2ba761c297bb1c0f80dc1ace616ef7089b08a799c；發布候選（B）7df17ff0feb2e1bb15379fe58fd3e7fdd25f36dcb2a20fb93d196f249d05fb3d。

B 每席五個材質共用一個 per-instance 的 3×Float32（sin及cos各乘以動作強度、保留），前綴 12 B／隻／近景繪圖幀（120 隻 1,440 B），無新增三角面數或本體繪圖呼叫；不等於免費：行進中會多頂點著色、每隻位移/相位上傳。原始樣本不支持將軟體 driver 的時間差當作硬體 GPU FPS。

A/A 同版噪聲控制 行進：P50 103.4 → 77.0 ms，4 對區塊比值 0.70 / 0.68 / 0.83 / 1.65。
60 隻高畫質：舊版 vs 預烘焙 B 的獨立重測 行進：P50 57.4 → 69.1 ms，4 對區塊比值 1.33 / 2.44 / 0.89 / 1.05。
120 隻標準：舊版 vs 預烘焙 B 的獨立重測 行進：P50 59.5 → 53.8 ms，4 對區塊比值 0.97 / 0.89 / 1.02 / 0.83。

## 風險與兩種原型
發布候選「B」預烘焙各頂點的波形係數，shader 每頂點只做點積，sin/cos 改成每一隻在 CPU 算一次。資料為兩個 signed normalized Int8，標準 / 高各 10,056 / 15,456 bytes，兩模型一次共 24.9 KiB，不按單位數或席位數增長。比較商用幾何全部 12,756 頂點，B 對解析波形的任意相位最大位移差 <0.000517（垂直）及 <0.000405（縱向）模型單位；底部 y≤.24 及前端 z≥1.31 的位移為零。照片為遊戲真實網格與候選 shader 的兩個相位、固定一個鏡頭，不是比賽 HUD，不代表玩家遠距離也能辨認。

早期「A」直接在頂點算 sin 與 smoothstep。它與 B 都能通過靜止像素相同及行進變形測試。早期 A 的舊版→新原型在 60 隻高畫質有 71.9→125.5 ms 的初測，但隔一輪卻有 239.2→217.6 ms；同版 vs 同版 103.4→77.0 ms 也有雜訊。因此不主張「更快」「一定零成本」或從這裡外推手機 FPS。B 首輪 120 隻標準的四對全部比舊版慢，應保留大量單位壓力追蹤，不用正常單隊覆蓋這筆負面結果。

|原始資料|內容|
|---|---|
|baked.json|發布候選 B vs 靜態正式舊版，全矩陣（上表）|
|bakeFirst.json|高畫質 60 隻同一候選 B 的獨立另一輪|
|aa.json|同一舊版 vs 自己，高畫質 60 隻|
|repeat120.json|標準畫質 120 隻預烘焙 B 獨立重測|
|both.json、repeat60.json|原型 A 初次及 60 隻高畫質複測，非最終候選|
|candidate-prototype-A.mjs|精確原型 A 程式，SHA-256 ff6962809bebc015f2fabd76c43e1fc13d69b68d12f6e26a371f061b53a583b6，僅供在獨立 v6-68 checkout 改名取代 ground-motion-art.js、重做原型 A 對照|
|warbringer-poses.webp|雙畫質實際 WebGL 放大，半週期兩個姿勢|

重跑（Node ≥22、已安裝 Chrome/Chromium；在腳本所在目錄，打開臨時 localhost）：
```sh
CHROME=/path/to/chrome BC_BASE=/path/to/v6-67 BC_CAND=/path/to/v6-68 node run.mjs baked
CHROME=/path/to/chrome BC_BASE=/path/to/v6-67 BC_CAND=/path/to/v6-67 NUMS=60 QS=high node run.mjs aa
CHROME=/path/to/chrome BC_BASE=/path/to/v6-67 BC_CAND=/path/to/v6-68 NUMS=60 QS=high node run.mjs bakeFirst
CHROME=/path/to/chrome BC_BASE=/path/to/v6-67 BC_CAND=/path/to/v6-68 NUMS=120 QS=std node run.mjs repeat120
```
