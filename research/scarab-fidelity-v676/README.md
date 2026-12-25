# v6-76｜聖甲蟲接觸、濺射與沉沒殖體落點（對局格式 77）

2026-12-24 台灣時間。正式基準 v6-75／F76，GitHub main 5040f2ece5fd58ef53b151f74f73a1a779d2856f，tree 637c2485eaa63ea44a495f7f1c0675e20713f260，前版發布 workflow 51588932131。依使用者晚間「有證據的成果逐步進版」安排，這次**合併三條已獨立確認、再經同場驗證的格式77校準**。兩條聖甲蟲修正和沉沒殖體落點分支彼此獨立。保留 v6-75 女武神待發火箭、空濺、海盜偏位所有修正，保留已付款部隊不可吞兵的公平性例外、每席每種類砲塔限購一次等規則。

## 1. 兩框已接觸，還沒起步的聖甲蟲

[OpenBW 固定來源的 order_ScarabAttack](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L7433-L7473) 有目標指標時，接觸條件是聖甲蟲的框和目標框間距 ≤ 武器 #82 內圈的一半，即 10 原圖像素（兩個完整外框，不是中心距離，不是視覺圖像範圍）。#85 真身 5×5，選取圈和 placement 是不同資料欄位。源碼並未要求此時能直線到達敵人中心。舊 F76 即使已經夠近，在第一次移動前仍把一個地形／障礙路徑試算混入接觸判定；可能令原本應在 +2/+3 啟動的引信延後甚至一直無法命中。F77 只在原有合法活靶、未啟動、未逾時、尚未移動的同一階段，用現成外框距離直接提交引信到期幀（原先的 +5）。不會移動彈體、跳過障礙、放寬移動階段的接觸或增加武器射程。舊格式仍走原試算。

| 控制（固定原生出膛點以分離起點偏差） | 數量 | F76 首次扣血幀相符 | F77 首次扣血幀相符 |
|---|---:|---:|---:|
| 靜止部隊／光砲角落 | 864 | 652 | 784 |
| 指定幀改變目標位置的角落控制 | 288 | 144 | 282 |
| 中遠距離單砲阻隔 | 800 | 588 | 588 |
| 原有 #162 光砲旁實際可射站位 | 928 | 490 | 786 |
| 短暫靠近又離開的移靶 | 128 | 60 | 104 |
| 建築本體（#156/162/144/146）當靶 | 2,860 | 2,677 | 2,703 |

**在原生 +2 啟動的子組，改法的因果最明顯：** 原圖固定砲旁活靶624發，同出膛點由328/624→624/624；以建築本體作靶的1,428發，由1,402→1,428。網頁若保留本身的出膛點，後組只是1,372→1,380，不裝成所有方向、角度與瞄準偏差都已解。短暫移靶的一個控制中，原生44發於起步前鎖，32原靶在爆炸前移走而沒有扣血；F76 卻追上32，F77 恢復44/44鎖定幀與32無傷／12受傷。其餘需要先移動、找額外周界到達點者仍存在不同。所有控制逐步實際遊戲模擬，不是用原生答案替換 web 引信；供同原生出膛點只是刻意隔離另一個待研究因素。

## 2. 旁傷的候選範圍，而非縮小傷害環

[OpenBW bullet_deal_splash_damage](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L13776-L13823) 先用外圈半徑的方框列舉，再用外框到點的距離選擇傷害比例。對 #82 及所用同系 SPEED 的最大 unit-finder 擴展，候選的實際內框要在 x±60、z±60 交會；右下採 box.r−1、box.b−1 才是索引內框，並非外框。原本 F76 用距離就允許若干負 X／負 Z 的 60px 邊緣物件額外吃到75點（或對應體型及護甲的四分之一傷）。F77 僅將源碼可證明的候選幾何加進聖甲蟲 #82 的單位、輸送塔、固定與加購砲塔，保留 20/40/60px 三環、傷害值、同席免傷與不同席旁傷規則，不改 Halo／海盜或 #82 的無敵／轉控等其他語義。

- **7,392** 個原生實際發射、固定邊界配置：10 個地面兵種及4個建築（英雄與普通用原圖生成ID），三種席位關係，四方向，19/20/21、39/40/41、58～62px 和四個橫向偏移。源碼唯讀 hook 正好在扣血瞬間確認實際 finder／框距／HP，不使用前一幀位置冒充當下；7,392/7,392 原生 HP 與未加 hook 相同。內框候選判定和真正傷害／無傷均7,392/7,392相符。對應網頁已啟動的傷害步：F76 7,168/7,392 金額相符，F77 7,392/7,392。224 個額外舊傷全屬負軸 60px 外緣。
- **3,024** 個子集另由網頁實際開火、飛出、+2 鎖定、+7 影響，並配置同一目標和旁傷見證物；槍口、主靶和時序都未重寫。F76 2,912/3,024，F77 3,024/3,024，112 個多出的旁傷均消失。源選擇器和 Web 各自走正常流程，建築護甲、敵／盟／同席一併核對。

![比較圖](Scarab-F77-fidelity-validation.png)

### 非定向自然對局（本次整合第三條沉沒殖體校準之前）
五組各3分鐘的 F76→僅前兩條 F77 candidate，首次發生差異的 step 分別是919、1867、3620、3154、1412。第一個不同的實際狀態皆為一個在原生 finder 應被排除的邊界旁傷，F76 額外扣75、F77 不扣75（異形蟲、陸戰隊、刺蛇、掠奪者）；沒有先觀察到其他武器、路徑或經濟差異。這是有意的來源校準，所以新格式對局後續結果可能改變，不要求與F76一律相同。詳細記錄見 new-format-scarab-only-results.json。這些結果是加入沉沒殖體 point-only 之前，重跑完整三條 gate 時，首差也可能先出現沉沒殖體效果座標。

## 3. 沉沒殖體 #53 效果落點（獨立的第三條校準）

原生沉沒殖體單位 #146、武器 #53 的 atTarget 彈體不是單純標在步兵中心，會從發射者方向對目標內框做界線裁切。[OpenBW get_bullet_appear_at_target_pos 與 fire_weapon](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L14508-L14538)。以同系 SPEED／固定 OpenBW 的640個真正彈體出生點控制，舊點632不同，改用網頁現成 sourceAtTargetPoint 後640/640一致；80個真 step 完整發射對照也一致。另707個原生真正 #53 出生→命中事件，707同樣落點、+5幀，704原靶仍有指標、3個因死亡清除指標；零重新指定別靶。F77 只改沉沒殖體效果的固定 x/z 與 tx/tz，不改發射目標ID、對象選擇、射程、同兵種傷害/優先級、五幀交付、砲塔本身朝向或發射節奏。若原目標死亡／轉控，之前的合法性與 fizzle 判斷保留不變。光砲、孢子殖體的 delivery 不變。[原生傷害仍針對指定對象](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L14086-L14100)。更完整來源與排除說明見 [第三條獨立來源紀錄](SUNKEN-POINT-RELEASE-NOTE.md)。707筆實際命中事件列於 source-controls/sunken-impact-confirmation.csv；extract-sunken-impact.py 對另一份獨立原生測試的 native-cases/native-events ledgers 做交叉抽取，本身不是產生該原生測試的引擎。四份 compact QA 的 run-native.sh 可獨立重建640個實際彈體出生點及全部聖甲蟲 fixtures。本輪沒有採用仍待研究的原生砲塔索敵優先、重選計時、孢子對空飛行、固定點/RNG或風險較高的整套 cadence 變更。

### 三條 gate 的同場隔離驗證
96場、9,600步實際混合控制（四席×四方向×三種塔×72/168px），192發聖甲蟲正常開火及影響、64次沉沒殖體實際扣血。與 F76 比對，僅在每一筆沉沒殖體 projectile/impact 的 x/z/tx/tz 欄位做正規化後，逐步整個狀態與事件全相同。160個步驟的座標確有預期變化。此處刻意把聖甲蟲放在兩版已一致的路徑／旁傷條件，目的是驗證第三條的獨立性，不把其座標變化誤認成判定或傷害差異。

## 4. 不隨本版整合的研究

- **槍口與母體轉向**：[release_fighter](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L4147-L4183) 以真正母體 heading 與25px定點向量決定出膛點；256 個向量可由數學量化完全重現。但是網頁目前母體是連續角度。以同樣 source atan 固定點量化網頁自身角度，615 個靜靶接觸分類可以全對，但504個不同初始角與移動靶中出現12個原先分類正確卻會新提前啟動的案例。不能把目標方向當成母體實際方向，也不以整體數字改善犧牲已正確個案。本版保留原槍口。
- **路徑與狹縫**：原生5×5蟲確實能通過5px狹縫，網頁路徑圖候選在等距合法通道時仍可能找不到入口。新增狹縫端點的研究原型可還原通過／繞路，未能還原全部抵達幀；延遲開門/90幀失效仍與原生不同，不將路徑、碰撞或TTL候選混進。
- **死亡/失靶順序**：有真指標的10px與完全失去指標時必須抵達 move_target.pos 是兩回事。獨立576＋576組原生控制證明，實際扣至0同幀可能仍暫持未清理指標；幀末沒有指標不代表命令當下沒有。把最後舊靶中心當通用目的地甚至使部分定向控制更差。此版不修改失靶語義、#82無敵／轉控、跨棟路徑、一般選敵、其他武器、發礦與部署時鐘。這並非永久排除後續研究。

## 5. 資料來源與限制

固定 OpenBW 4b046d5f65302b10cb0a745f0fecd37ec85b20a8；合法使用者既有同系 SPEED SCX SHA-256 732e54aeae8d47257105a4d735f4fb30be4951b362587c42c19e3bf968de324f（94條觸發的來源對照地圖）。測例停用原圖觸發、當需要時調整 HP／指定目標路徑，以隔離實際物件引擎行為；不是 Blizzard 2009 客戶端或今日重新取得原附件的證據。上方計數是刻意控制條件，不能當成一般對戰錯誤頻率。真實地圖原有25個 #162（不等於每席光砲數），逐個可射性檢查後20個原位砲附近共928個合法配置；所有測例的原有砲不移動，不宣稱自然對戰等概率出現。

## 6. 發版驗證（完整三條 gate，非前期兩條原型）

雲端 Linux 6.18.64 x86_64、Node 24.24.0、npm 11.21.3、Python 3.12.16、g++ 14.2.0。實際頁面為 Chromium 158.0.8127.0／ANGLE SwiftShader WebGL；此非真實 Android 或 macOS 實體裝置測試，也不是 FPS 基準。

- `npm run build`、`npm test`、`npm run test:v676`（四個實際專項串行命令），`test:v670` 至 `test:v675`、`test:scarab`、`test:combat`、`test:defense`、延伸 attack cadence 的43份歷史重播均 exit 0。過程首次生成因暫存容量不足而中止，釋放該工作自有暫存後完整重建成功；早期瀏覽器預驗發現新格式未列於入口允許清單，加入正式 F77 常數後重新生成、完整重測，不忽略先前失敗。
- exact F76 舊版程式對照新程式仍選舊格式：12場、21,600步、50,916事件，完整狀態與有序事件逐步完全一致。含 F76 四場（之一先從北購女武神、南購海盜、中途北購掠奪者）、F75四場，以及 F69/72/73/74；沉沒殖體另做舊版本直接640與7,200步/9,862事件，一致。這些同樣保證前版的空軍 gate 未因本次整合退回舊規則。另14筆 F69/72/73/74/75/76/77 紀錄（每筆600步，四電腦／雙人購兵）逐筆取得摘要、匯入、驗證全部相符，記錄見 replay-parity-results.json。
- F75／F76及更早歷史入口與專屬 verifiers 均保留；檢查91個既有 history HTML／Worker 檔案逐位元組與 F76 樹相同（含 dev05 舊入口）。新頁的106個 import map 項與前版同鍵，104項新版本 query、2項靜態 vendor 不變。F77 是新入口與獨立記錄 Worker，不修改舊文件。
- 同一瀏覽器 profile 實際使用 F76 北席直式390×844，225步、摘要 b4237a38。暖切至 F77 西席直式390×844，205步、摘要7d1b21f7；新版 Worker 同時驗證這兩個實際下載記錄（摘要逐字一致）。另 F77 東席1280×800、19步、摘要 bb1ec8ee，UI實際點購兵及匯出／匯入成功。頁面錯誤均零，至少820個繪圖呼叫；這些瀏覽器控制實際使用 WebGL 只驗證操作與記錄，不代表裝置效能。
- `validation.tsv`、`integrated-tests.log`、`browser-results.log`、`legacy-parity-results.json`、`sunken-old-parity.log` 是本次三條 gate 驗證紀錄。

## 7. 重跑方式

    npm ci
    npm run build
    npm test
    npm run test:v676
    node dev02-four-seats/qa-extended-attack-cadence.mjs
    # 有上一版 exact F76 checkout 時：
    node research/scarab-fidelity-v676/legacy-parity.mjs /path/to/F76/dev02-four-seats dev02-four-seats /tmp/f76-parity.json
    node research/scarab-fidelity-v676/replay-parity.mjs /path/to/F76/dev02-four-seats dev02-four-seats /tmp/f77-records.json
    node research/scarab-fidelity-v676/new-format-natural.mjs /path/to/F76/dev02-four-seats dev02-four-seats /tmp/f77-natural.json
    # HTTP 不是 file://；CHROME 指所選平台可用的測試 Chromium。
    python3 -m http.server 8887 --bind 127.0.0.1
    CHROME=/path/to/chrome node research/scarab-fidelity-v676/browser-qa.mjs
    BC_DESKTOP_ONLY=1 CHROME=/path/to/chrome node research/scarab-fidelity-v676/browser-qa.mjs
    # 原生來源可從合法自有資料重跑：
    OPENBW=/path/to/pinned/openbw SCX=/path/to/authorized/map.scx MPQS=/path/to/authorized/StarEdit OUT=/tmp/scarab-source-control bash research/scarab-fidelity-v676/source-controls/run-native.sh

原生來源重建腳本會產生資料及四個 compact QA fixture，輸入資料與原生編譯二進位均不附在 Git。既有第一、第二輪完整研究包分別為 BattleCraft-v674-Scarab-size-contact-route-source-controls.zip 與 BattleCraft-v674-Scarab-path-contact-gates-round2.zip，含逐幀源資料、候選路徑和數學分析；此正式版只納入上述三條獨立、專項驗證後的 gate。
