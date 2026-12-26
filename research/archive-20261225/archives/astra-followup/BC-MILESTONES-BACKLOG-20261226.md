# 《十字對衝》歷史里程碑與其他待辦議題總表｜2026-12-26 07:56（台灣時間）

**整理範圍**：BattleCraft v5 原型至 v6-76，及截至本日研究備份。這是接棒與排程檔，不是新版變更公告；不含目前密集研究的「聖甲蟲、掠奪者路口、自殺蟲」三條線的細部機制，只在版本和交叉依賴處作簡短指引。其他項目包括原作規則、效能、攻擊／索敵、兵種、經濟、出兵、砲塔、多人／迷霧／裝置、介面、美術與音訊。

## 0. 版本、證據與決策的基準

- 目前正式版為 **v6-76／模擬及重播格式 F77**：[遊玩][play]、[主線 a409d44][main]、[PR #103][pr103]。該提交是 2026-12-25 10:10 台灣時間；不是研究分支版本。舊版入口、舊重播驗證保留。STATUS.md 最上方記載 v6-75，須與最新主線資產／版本號一起判定。
- 研究保存：[2026-12-25 備份索引][archive]、[前次總里程碑][milestones]、[221項檔案與462件分片的校驗清冊][manifest]；研究候選或文檔上傳不等於正式玩法已改。圖、CSV、重跑腳本、未採候選應一起保存，歷史錯誤用旁註校正。
- 三種不可混淆的證據：① 2009 論壇原附件 CHK（靜態資料、部分早期相容實測）；② 同系 SPEED SCX／OpenBW 4b046d5f（重建引擎、有相容補丁的情況須指明）；③ 網頁正式版／實驗版。另有普通星海爭霸 DAT、非 SPEED FastBlack、SC2 重製、以及暴雪標準網站資料，不能直接替代2009地圖的英雄ID與覆寫值。OpenBW 真實執行也不等於暴雪 2009 客戶端真實畫面。
- **狀態標籤**：「已發」＝主線正式版本已實作；「待驗」＝值得做或已有差異、尚未確立整局；「暫緩」＝使用者目前不急／未決定，不是永久禁止；「決定」＝有明確使用者授權或例外；「來源待查」＝文件曾記載、不能辨認是誰決定。P0 為基準與阻礙；P1 建議下輪原作機制；P2 次要優化和平台驗證；P3 未急／須再決定。
- 2026-12-22 13:00 用戶明確校正方向：**優先還原2009，不可只因沒有穩定效能收益就否決玩法修正**；追效能是因卡頓連發礦和節奏都走樣。其後 12-24 與12-25 明確允許已確認、已測且可合併的修正進版，不能將昔日 Dot 自訂限制稱為玩家永久規範，也不是要求所有尚未定案候選強制發布。

## 1. 最早原型至現在的正式里程碑

以下日期取 Git 主線提交（台灣時間）；同批一併整合、研究入口、跳號保留證據差異，不虛構每個號碼獨立上線。此表中的三條密集線僅作版本銜接。

| 日期／階段 | 里程碑與已發成果 | 版本／依據 |
|---|---|---|
| 11-25～11-28，早期 v3～v5-9 | 遷移原型、三維戰場、四方向兩隊 2v2、一玩家三電腦／觀戰、站信標等待並重複購兵、固定步進、血條、分色戰況事件、初始音訊及六→九兵種。舊核心過載及早期耐久值是已淘汰原型，不是現規則。 | [DEV01/02][dev]、[歷史交接][status] |
| 11-28～11-29，v6-0～v6-4 | 移動與戰鬥基礎、直接技能按鈕、失守後改派、攻擊物件與兵種候選。早期共同移速、近似射程及可選性取捨後續多次被源資料取代。 | [v6-0][v60]、[v6-4][v64] |
| 11-29，v6-5～v6-8 | 依 SPEED 的兵價與每批數量；三筆收入中的基礎 +35、額外 +75 確立；AI 守城、買兵、技能判斷。 | [v6-5 #17][pr17]、[基礎發礦][min35]、[額外發礦][min75]、[AI][bot] |
| 11-29～11-30，v6-9～v6-14 | 依道路比例校準佔位、射程、武器距離；主城改輸送塔、去過載；全地圖清除與控制（玩家例外）；原附件兵種自訂數值、開局塔群、科技和合法攻擊數值。 | [#22][pr22]、[#24][pr24]、[#26][pr26]、[#27][pr27]、[源數值][stats13] |
| 12-01～12-03，v6-15～v6-24 | 部隊血條／購兵浮標／備用出兵區，十五兵種與兩種畫質，R18 美術優化，共用戰場渲染的圖鑑、個人直式近景、原圖移動尺度、真 1× 時鐘與攻擊節奏。v6-18 是研究候選線之一，不等於獨立正式入口。 | [#28][pr28]、[#29][pr29]、[#30][pr30]、[#32][pr32]、[#35][pr35]、[v6-24][v624] |
| 12-04～12-05，v6-25～v6-31 | 長幀補跑與半速、Safari 暫停、工兵第三筆收入、建築修復、35分鐘採礦實錄曲線、十一種普通攻擊逐幀校正、統一 NPC／塔彈／特殊攻擊的尺度。 | [v6-25][clock]、[v6-26][pause]、[v6-28][repair]、[v6-29][probe]、[v6-30][cadence30]、[v6-31][pixels31] |
| 12-05～12-07，v6-32～v6-39 | 三條密集研究另案中的彈體研究；音效分區去重、重要事件優先與鏡頭定位；四款軌道美術、懸浮太空站、空軍空位落位；恢復選兵3D旋轉與外平台縮短。 | [音效35][audio35]、[音效36][audio36]、[#52][pr52]、[#53][pr53]、[#54][pr54] |
| 12-07，v6-40～v6-48 | 三條研究另案之一的自殺蟲追蹤；預備視角與背景同步、+35 改雙拍、海盜／巨人／異形蟲三新兵與五欄；中央十字通行、單兵避讓、四席防線與兵種完整屬性、自然回血及護盾、巨人兩種畫質重製。v6-46布局報告與 v6-47 正式整合需分辨。 | [v6-42][income42]、[#58][pr58]、[中央][center]、[避讓][collision]、[布局][layout]、[三兵校準][trio]、[回血與巨人][regen] |
| 12-07～12-09，v6-49～v6-60 | 移除視線遮蔽的出兵門與灰管架、下載紀錄、取消局部等待；環景慢循環、購兵透明／肉粉與唯一選取框、修正舊快取、預備畫面、成功援軍閃耀、按鈕響應式高度、文字比例、近景55°及原圖背景等比微裁。主要續沿F67，舊版美術保留。 | [49][spawn49]、[50][wait50]、[51][orbit51]、[52][orbit52]、[53][shop53]、[55][shop55]、[57][prep57]、[58][shop58]、[59][shop59]、[60][orbit60] |
| 12-17～12-19，Claude 交接＋v6-61 | 維護版版本化：同格式 F67、歷史重播校驗、渲染 UI 與嚴格跨端比對分離、程式整理、購兵迷霧事件過濾（尚未接UI）、本機紀錄匯入驗證及研究回歸。 | [#75][pr75]、[接棒紀錄][handoff]、[#88][pr88] |
| 12-19，v6-62～v6-64 | ②共用每步活單位ID和索敵索引，④地面碰撞格從字串改整數，③先兩軸確定超距排除後再算原式；第2、4與安全初篩均已正式上線，並非仍僅研究。 | [#89][pr89]、[#90][pr90]、[#91][pr91] |
| 12-19，研究站 #92 | v6-61／64 平行索敵、數值打包、2／4 Worker；發布獨立研究頁，不取代正式同步處理。主線和正式玩家 HTML 無單獨 v6-65，勿把 #92 研究發布補寫成 v6-65。 | [#92][pr92]、[平行研究][workers] |
| 12-22～12-23，v6-66～v6-68 | 三條密集研究的補彈／攻擊及接觸更新；掠奪者行軍背甲步態（純美術、負載可回退），F69。 | [#93][pr93]、[#94][pr94]、[#95][pr95] |
| 12-24，v6-69 F70 | 敗席殘兵：停止新索敵與新攻勢，保留已接受的行進點、被攻擊、碰撞及已發彈。 | [#96][pr96]、[源對照][residual] |
| 12-24，v6-70 F71 | 空軍落位原生幾何與順序；Hyperion 英雄對空 #24 傷害類型 E→N；加購砲塔進地面障礙索引。 | [#97][pr97]、[源對照][fidelity70] |
| 12-24，v6-71 F72 | 破壞能3/15/30px旁傷涵蓋活建築與單位，己席免傷、其他盟席可受傷，不是地空武器統一修改。 | [#98][pr98]、[獨立驗證][archon71] |
| 12-24，v6-72 F73 | 女武神逐枚檢查全場活躍彈體80門檻。79只容一枚，滿80不新增Halo，其他武器不受此門檻；已出的保留。 | [#99][pr99]、[原作控制][halo72] |
| 12-24，v6-73 F74 | 每席三種加購砲塔各限一購；共用槽、換塔／毀塔不還資格，滿血不禁尚未買過的另一款。 | [#100][pr100]、[原作控制][tower73] |
| 12-24，v6-74 F75 | 付款、待發、逐批入場分離：已付全部部隊保留，不因堵塞少拿或重複扣礦。 | [#101][pr101]、[驗證][deploy74] |
| 12-24，v6-75 F76 | 女武神原靶死亡與成功轉控取消待發火箭；空濺外圈及無敵旁機；海盜罕見原圖整數偏位。 | [#102][pr102]、[驗證][air75] |
| 12-25，v6-76 F77 | 結合三條研究另案中的幾何校準與地下菌落命中效果座標規則；原引擎距離整數公式維持正式基準。96組整合指令、9,600步；43份既有歷史重播、舊入口保留。 | [#103][pr103]、[驗證][fidelity76] |

## 2. 已確定且應保留的使用者決策與來源例外

這張表不可由早期試玩文檔顛倒。完整逐條調查見 [12-24 決策來源稽核][decisions]（86項，當時v6-71/F72；部分已由後續版本更新）。

| 決策 | 目前做法／應避免的誤解 |
|---|---|
| 原作優先（12-22），已驗證即適度進版 | 效能需量，但不以穩定快速為玩法修正的否決標準。不要用未定案候選改玩法換速度。 |
| 四席公平（12-07） | 生兵區中心距己方輸送塔中心統一96原圖px，西席來源144，移48；防線與加購位置一起校準。這是玩家明定的幾何公平例外，不宣稱原圖四席本就相同。 |
| 不吞兵（12-24 19:20） | 2009相容控制可能扣全費卻只建立部分。在網頁不採用損失；入場可分批，已付全數會保留。不能為還原1700單位池、暫存區或其他引擎上限而自動推翻。 |
| 直接全地圖清除／控制（11-30） | v6-12 明確使用者要求先取消區域限制，只作用於合法非免疫敵軍，自己／盟軍／建築不受技。原附件與鏡像 Armageddon #1 的作用區及陣營不同，不能直接回寫。 |
| 原型核心過載移除 | v6-11 已按來源使用輸送塔，不保留原型自動扣血。若後續想加另案，不默默恢復。 |
| Havoc 清盾、主動技能 | 「Havoc 先不要加」是暫緩而非永久取消。主動科技可研究，但人類沒有好操作前不要讓電腦單方面使用，此約束不等於關掉所有地圖原本的被動科技。 |
| 舊指令與數字 | v6-50 取消局部等待，不能以後見效能研究把舊等待默默加回；12-25 23:53 選定原引擎整數距離公式，畢氏方案保存但不用作替換基準。 |
| 驗平台不是驗瀏覽器（12-18） | SwiftShader 是某種可重跑環境，不是一定要有的驗收規則。換適當瀏覽器可做等價平台驗證，仍保留跨端嚴格摘要差異。 |
| 女武神80與購塔資格（12-24） | 撤銷早期文件「不移植80」取捨，v6-72 已發布；購塔以原作為準，靜態trigger 無滿血／滿盾阻止未用資格的條件，v6-73 已發布。 |
| 外觀與手機操作 | 5欄×4列、18兵種兩空格；上方六鍵居中兩排、透明＋肉粉、唯一選購亮框，v6-53 的響應高度80%原則（先前固定32／36、38／40是歷史試調）；正確比例字型、個人55°、背景不模糊。 |

**仍不得當成玩家已選的事**：來源早期不移植塔的偵測／電力或菌毯、英雄與普通值是否統一、全兵種共用移速、固定攻擊間隔、飛螳彈跳同距ID、火蝙蝠一開始排三波、破壞能未暖機動畫鎖是否忽略、空軍固定推開規則、重播平台浮點統一、三種給礦執行緒、完整遮蔽規格等，均依當期版本與實驗條件追蹤。看到「不採用」舊文不代表現代仍禁止；玩家有新決定就另作勘誤。

## 3. P0：原作資料與可重跑性（未完成，12-26 新阻礙）

- 已有所有 SCX 樣本的精確校驗與匯出結果。[來源清冊][sourcehash] 記錄原論壇附件SCX（47,973 bytes；SHA-256 **2c174ba874184625a0e61dd3eea50f5c11ac0918137212206f20de15e922cd29**）、同系2tzpVkp9 SCX（47,872 bytes；**732e54aeae8d47257105a4d735f4fb30be4951b362587c42c19e3bf968de324f**）等。不是同一個檔。前93 Trigger 僅 #1 有已知差別，鏡像另有 #94；需保留版本層級。
- 12-26 搜索：108個GitHub分支、97個PR refs、456個可達提交、132份精確SHA備份ZIP（含巢狀共有8,822成員），沒有原 SCX/CHK/MPQ 母檔。相關工作區及3D素材等儲存庫也查過歷史。舊 [CLAUDE.md][oldlocal] 明載本機研究目錄未公開；[v6-29 報告][probe] 明載**使用者曾提供 StarEdit 壓縮檔**，從中只提取三個 MPQ 作為引擎對照；該報告可追溯，但目前 GitHub 無其母檔。本日已確認使用者 12-12 提供的 StarEdit.zip 舊雲端連結仍可開啟並有下載按鈕（過去已驗證三個 MPQ，本次未重新下載）。另找回 11-29 的採礦空白衍生 SCX（6,634 bytes）及 ZIP；已獨立[入庫][recovered]。原始地圖完整母檔仍待使用者自行在本地端查找，不得把歷史匯出或衍生圖當可重新開完整引擎。
- 下一步：優先取得已授權母檔，逐一對雜湊、地圖身份、OpenBW pin、相容層（MoveUnit、Accumulate、Wait/修改規則及英雄例外）與遊戲資料來源。若仍缺，使用既有原生逐幀、人工元件和真正F77網頁試跑做階段研究，但明標**未新增原生完整引擎實驗**。不把 protected 音樂、第三方遊戲資產或私人資料連結再分發。既有研究包和必要重跑程式可上傳。

## 4. P1：距離、索敵及效能（12-11～12-25）

| ID／議題 | 已發與研究心得 | 下一輪與驗收 |
|---|---|---|
| E01 ②資料結構／資料生命週期 | v6-62（12-19）共用每步活ID索引、按需建立候選資料；同順序選敵、命中與死亡事件。已正式。 | 保持一局多數更新最少建立次數、檢查早期 hot path/字串轉換及物件分配。候選依 CPU profile 排優先；不能把ID索引改成允許攻擊死靶少打一下。 |
| E02 ④地面格鍵 | v6-63（12-19）整數取代地面碰撞格的字串；600混編P95 20.11→17.21ms，2×十秒欠步峰48/52→6/7，完整狀態和43舊重播通過。**空軍鍵沒採用**，不是同樣效能。 | 維持格邊界及多兵碰撞順序，勿混同兵ID、武器距離及空軍物理。 |
| E03 ③整數距離與查表 | v6-64 已上確定超距兩軸初篩，不是完整LUT。12-25 已選原整數式：21門檻354,371個幾何點，畢氏平方11,018差、floor8,714、round9,609；單查max dy還多收48。安全界灰帶、精確兩軸表及原值表零差；但最快方案取決於場景。 | 保持原式，優先研究避掉整片肯定不可能區域；LUT先用現版416、600、900、1200隻，多次配對、含近遠集團/出生遠群/壓家，逐步精確事件。禁止近似畢氏替換已選基準，也不能把查表「遇到最終會選中的敵人早」當作整步變快。 |
| E04 ①平行索敵與 Worker | 12-19 研究站對v6-61與64：900混編v6-64 P95 原30.76ms、打包18.61ms、4W15.80ms；2×欠步有改善，但600隻4W約7/19步峰、原版約2/6更小。限制2核心600隻時打包11.17ms vs 4W16.74ms；900隻每步邏輯傳輸約0.85 MiB及等待。不正式發布。 | 先維持單一對局狀態擁有者，完成一整步才發布；看0/1/2/4/8 Worker、聚集／均分、核心受限與主線同步成本。背景、暫停、重開、輸入、跨端、歷史重播皆需驗證；低負載可自行回退，別硬寫固定兵量或固定Worker最好。 |
| E05 一般索敵先找附近／座標排序 | 12-12 多案：400追擊每步中位11.07→4.93ms、600混編24.50→10.05ms；400密集21.52→17.31ms，但P95仍約24。座標排序有時較佳，OpenBW 逐位置更新索引與前16入列順序有行為含義，網頁既有候選還未換。10套查表有部分收益、密集區不穩。 | 安全區域過濾不改候選語意；若移植原生選敵用獨立玩法案，明確優先級、候選前16、同級順序、準射幀；不以一律最短距離改之。一般單位現行共用索引優化不代表原生排序已還原。 |
| E06 空軍空間索引 | 12-19 地面鍵以外的空軍整數鍵、12-24不同分布控制未有一致收益，鍵型本身無物理變化。 | **P2低優先**：分布／兵量／是否重疊、空軍格更新成本，先新腳本量測，再談替代；不要把空軍排斥規則與鍵型優化混在同一PR。 |

同一壓測要記對局版本、格式、種子、位置和兵種、渲染開關、時間戳。1×每步平均33.3ms、2×每步16.7ms只是假設全時間可供模擬；主線還有繪圖／輸入／音效，不能憑中位數宣告在手機順暢。優先保留第10～20秒注入負載、結束後補跑、實際步數及峰值欠步同軸圖。用 v6-61/62 放大差異作診斷，亦需正式最新版重跑避免歷史瓶頸誤導。研究資產：[②][perf62]、[④][perf63]、[安全初篩][perf64]、[Worker研究][workers]、[距離比較包][distzip]及[完整備份][manifest]。

## 5. P1：原作換算、英雄／普通兵與一般作戰機制（12-22～12-25 稽核）

### 5.1 已確定的數值與換算

- 18 種可購兵為 **14英雄、4普通**（#47自殺蟲、#44守護者飛螳、#58女武神、#60海盜攻擊機為普通）。依原圖 Create Unit ID、UNIx 覆寫、DAT 武器與實際有效開局升級計算；不拿官網普通兵表蓋掉英雄自訂值。最新稽核18/18血量、盾、甲、體型、判定框、有效索敵距離相符，27合法地空武器的ID、單發基傷、射程相符，發現並已修正戰巡對空#24 的N/E類型。61×4＝244個等級欄已核對。證據屬12-24稽核，不代表18兵的一切行為都完全相符。
- 32原圖px/tile、8px/walktile，以320原圖px對9.5世界單位（即0.0296875世界單位／px）校準主道；30 ticks／對局秒，來源幀由 floor(tick×50/63) 對應約42ms，保留個別整數階段。DAT捕獲9種慣性兵、另9種iscript步幅兵需區分，不能一律拿DAT top_speed當實際每幀位移。原生矩形是判定框邊距，不等於模型半徑、選取框、建築放置格或中心距；使用者明確選整數距離式。
- 原圖的遊戲秒、source frame、網頁30Hz對局時計、實際牆鐘與畫面FPS要分開。歷史 StarEdit Elapsed Scenario Time 使用16邏輯幀／遊戲秒，固定OpenBW 曾直接比current_frame；2009 Havoc門檻600不是先假定WEB 10牆鐘分鐘，也不能把現用相容修正視為暴雪證據。
- 自然回復 v6-48 已對：具有回血旗標的活單位＋兩款異形塔，每來源幀4/256HP；容量>0的護盾每來源幀7/256（受傷不重新等待）。18種可購兵唯海盜有盾，750血＋1盾，所以約37來源幀滿盾不是快速回750血。輸送塔9,999盾，預置及購買光砲6,000盾；重騎兵、狂戰士、破壞能、斥候、掠奪者在此圖0盾。採原作而非通用種族假設。以上再持續用新研究查遺漏，不需重做既有校正。見[兵種名及價格][names]、[源能力表][tech]、[歷史武器時間][cadence30]、[自然回復][regen]。

### 5.2 尚待完成的獨立戰鬥議題

| ID／優先 | 實質差異、已確定部分 | 建議的獨立對照及完成界線 |
|---|---|---|
| C01／P1 **巨人車體、獨立砲座與選敵** | 巨人外觀及Hero #17 對地160/對空256px等校正已發，但網頁仍是一個機身方向與共用選敵。12-24 的F75原生研究4,920控制中96組曾同幀出現車體/砲座不同靶；僅換判威脅的觀察者，1,152組中400組改變下次真發射對象。較近同級並非必然可搶遠目標。 | 先做一般空/地雙靶、砲塔方向、舊靶/新靶、行進/站立/目標消失，分開車體與砲座各自視野和指令相位；與前期實測相同框距、不由子砲圖像推斷，量下次真發射及移動。待定；[巨人專題包][goliathzip]。 |
| C02／P1 **一般兵起手、保留舊靶與重判時鐘** | 12-05 v6-30 已校正一般11種攻擊起手／飛行等，180組首擊175相符、5差1F。後續發現同系引擎具有可見物件列表150F重新分派倒數及指令重置、保留最高優先目標與煞停餘量、每級候選先16。12-24的2,816配對636改變（512換靶、124取消）；七種延遲不同的兵均受影響。這些不是單純攻擊冷卻。 | 覆蓋重騎兵、陸戰隊、刺蛇、狂戰士、火蝙蝠、雷獸、破壞能等，近與遠集團同時進入、已接受起手、風險不同的敵人、靶死亡／隱藏／轉控。18兵合法域分表，保持先後順序與重播。先不用「始終打最近」或「起手永遠鎖靶」一刀切。 |
| C03／P1 **普通單位個別未完整機制** | 火蝙蝠原生多波、網頁早期一次排入三段；狂戰士可受共享相位而第一刀A第二刀B；破壞能原生未暖機初始動畫可多等一些幀，v6-30 明確未新增出生鎖。飛螳彈跳候選正方搜尋、同距排序、核心受傷和視野邊界；斥候雙發分別算甲等已校正基礎，但不要視為完整複製。部分早期「不加」來源不明。 | 各兵種逐幀分指令、動畫起手、真彈、命中、扣血、後續多次命中；用目標在中途死亡及位置改變的測例，先單兵再群體，避免改冷卻替代真正時間差。 |
| C04／P1 **空戰位置與原生排斥** | v6-38／70 空軍入場找可用位置已發，空戰仍依網頁配對推散。48px格在OpenBW用絕對floor(x/48)，網頁以中心相位導致原圖X8、Y24像素差；只改相位可同格吻合但編隊RMS混合（132場58改善/54變差/20相同）。搬運後首查舊格、跨席關係、方向、方向性位移／更新順序還要查。 | 先按原生格與場上更新的先後，對海盜、女武神、末日巨獸戰巡艦、斥候、飛螳、死靈式戰機等近遠、不同隊形與出生擁擠；只變單一因子。用位置、射程、首次命中、傷亡與實際過路，不能拿中心格正確就宣告空戰還原。 |
| C05／P1 **女武神後續與海盜空濺** | v6-72、75正式採80彈體、死靶／成功轉控取消未發彈、無敵旁機與外圈、罕見整數偏位已改。原始傷害級5/50/100圈等依武器機制處理，並非爆炸型=範圍或美術扇形=濺射。仍有全場彈槽回收、同一幀最後餘量及實際抽中何架的共享LCG；原生女武神40F、海盜8F iscript nobrk不是武器冷卻。 | 分「真接觸、准射、下一輪、空間finder、傷害受害者、同隊同席免傷、無敵／轉控、彈槽釋放」測；不得把前已確認差異再標成未發布。精確同種子全場抽樣未完成，逐發命中一致才談完整相容。 |
| C06／P2 **戰巡與其他飛行武器、地空雙域** | v6-70的Hyperion AA #24 N已修正，不意味普通戰巡也取該英雄值；海盜只對空、守護者只對地；來源連續飛行開火、投射物轉向與物件壽命等還有個別邊界。 | 同一英雄型的空地交叉、射程內外動態靶、盾與不同傷害體型、出生與投射物多段行為，核資料表＋命中原生證據。 |
| C07／P2 **敗席與被控制部隊** | v6-69 敗席停止新攻勢但舊路徑、被打、佔位與已發彈可繼續；v6-75 成功轉控處理未發Halo。並非把全隊凍結或直接刪除。 | 前後旗標、轉控、同一步敗席/發射/受擊順序、原有彈的來源玩家歸屬和舊重播相容，以相同場景核次序；未必要再改整隊。 |
| C08／P2 **普通地面佔位及道路修復** | v6-44中央真通行、v6-45局部避讓、v6-50取消等待、v6-70加購塔具實體障礙已發。舊原生控制中的短路和物理碰撞、停止重尋、側滑存在差異，不能由美術或正中央棋盤塞住外觀判定。 | 與密集路口線有交叉，但另測全飛地面交戰與非掠奪者，多方向一般部隊、塔位有/無、空隊/友軍/敵軍，保持不穿透。是否需自動路令另案，不把早期等待直接加回。 |
| C09／P3 **原作引擎能力的其他未開功能** | 33項於開局完成的單級被動、17類0等級上限欄和11保留槽已稽核；上限255不等於有科技商店。刺激劑已研究、Dark Swarm/Plague等資料與是否可用分開；多數原生技能未開，無合法取得裝備的兵不可臆造。 | 依 [科技樹][tech]、[特殊信標][powers] 考察 PTEx/PUPx/UNIx、建造與技能。主動功能先與人類的便捷操作一起設計，不讓AI先單方面用。未完成的視野、隱形、偵測、電力、菌毯等先判場景可觸發性，舊工程「不帶入」不是玩家永久禁止。 |

## 6. P1：原作經濟、出兵與指令的實際時鐘

| ID／議題 | 目前已發 | 下一步／待定 |
|---|---|---|
| M01 三筆不同來源 | 起始0礦；+35基礎、+75另一觸發時鐘，第三筆用原配置北80／其餘35探測機實驗曲線，前15分鐘照35分鐘資料，自15分鐘循環10～15分鐘段。v6-29替換過去固定+23；v6-42將+35改長短雙拍（1,508ms／兩筆）而非固定1.302秒。具體不購兵60/240對局秒+35累計79/319筆，已知相容實測吻合。+75首F1083、週期1112F為已量近似。 | 不把現在的固定曲線當原圖一直擁有實體工兵或完整Wait等價。先用同圖、原配置四席35分鐘與更多種子、礦位、過量80+探測器及低負載/高負載，分3筆逐來源幀列出財務明細；先查是掉顯示幀還是欠遊戲步，再考慮時間實作。 |
| M02 原圖觸發掃描與入帳／購兵相位 | 既有27,000F相容研究，#4免費補彈與#59發35同pass的1,505/1,505筆；#93+75另排程。#9等14種購兵在#59前、#77/78/86/89四種在後，故同一輪入帳可能影響能否成交。現網頁按各時鐘近似，不保證相位。實測連續買=98/101原生相容 vs 網頁100/102、短暫來回站旗39/42 vs59/57。 | 新實驗應分辨共享等待、Wait續行、Wait(0／10)、Hyper Triggers與每席觸發順序，記實際合法信標位置與購買成功／失敗、不只發多少礦。固定連續與短進短出分開；逐筆驗證再決定是否適合進版，不擅自重置公平例外。 |
| M03 時鐘、卡頓與發礦分離 | v6-24真1×、v6-25補步及0.5×已發；正式礦量依對局模擬時鐘。12-11 三案Worker僅搬倒數、真正入帳仍等模擬步，不能由其失敗推論經濟可以或不可以獨立。12-11 20:11使用者曾說發礦暫到此。 | 重要但**不直接換正式經濟執行緒**。記 FPS／每步時間／pending debt，主執行緒10秒負載、解除後是否爆發，對照1×／2×／0.5×與暫停、前背景、使用者實機。若探索獨立入帳另案需單一帳本、發礦與支出原子性、顯示何時更新、公平與重播。用戶只曾討論，未選任一架構。 |
| M04 付款／待發／目的地空位 | v6-74新格式完成分批，原生相容示例10架先到7、剩3後送；原生暫存爆滿可能全費只建立6，玩家明定不吞兵。704空軍場景、56地面部分／全堵與高壓5,600個飛行單位和960掠奪者等待已做壓力控制，留完整ID，解除後不額外收費。 | 研究原圖目的區與共同暫存具體放置幾何、到達時計、空地跨島相容、限制為何會出現；以實際空位、ID、扣礦次數、待發順序逐席測。不要移植吞兵、強制整批有位、讓已付部隊被離開信標取消，亦勿用同一等待規則替代原圖不同兵種的傳送。 |
| M05 AI 反覆卡在某兵種 | v6-7 已有守城與技能評估；12-08 v6-49／51受巨人/掠奪者壓制後只買刺蛇的控制再現，但180組v6-49和51購兵統計一致。當時整批無位、AI不知道出兵口可用或上波被掃滅。v6-74已換無損待發，舊結果需重測，尚未宣稱AI已改。 | 以F77壓家/空場、假定買得起狂戰士／破壞能／刺蛇的負對照，觀察AI真選什麼、在何位置付款、排隊與到場。改AI策略會改玩法，不可順手加入 source fidelity；與正式來源中「三電腦是網頁自己的策略」分開。 |

來源：[v6-42基礎入帳][income42]、[探測機35分鐘曲線][probe]、[額外收入][min75]、[來源節奏][source]、[無損出兵][deploy74]、[原始觸發時間附錄][minzip]。

## 7. P1：三款加購砲塔、原作塔群及主城

- **已發**：每席輸送塔（Pylon #156）是唯一勝負核心，9,999 HP＋9,999盾、100甲；六座固定光砲（#162，6,000血＋6,000盾、60甲、224px射程），另有共用加購槽。四席公平的位置、三種塔來源幾何及加購塔作地面障礙已校準。孢子菌落對空、地下菌落對地，操作顯示採台灣譯名。
- **已發／決定**：v6-73 每席每種500各一次，已用資格永久disabled，另一未用種類滿血滿盾也可替換。在原附件12條觸發的資料及336個相容控制、96個網頁控制確認，並非滿血不能買；原作的資料和加購出生成功/失敗相容層需分開。
- **T01 P1 真正進戰與連射節奏**：12-24 F76塔研究704組主矩陣，136,106框距與網頁相比全相符；源端名義光砲22／孢子15／地下32來源幀正確但真間隔與Web固定冷卻不同。4,955接受攻擊符合 DAT+((LCG(12)&3)-1)，另有主計時/150F重分相位。真走入射程48組原生+1～27F首枚 vs網頁0～10F；光砲首枚接受到發6F，後續不一樣。警戒、真正接受、出膛、抵達、回收拆做，重播需固定共享LCG順序並測生成／剛買塔與原本活塔，勿硬套均值。
- **T02 P1 砲塔索敵**：原生塔先威脅級、每級最多先16進列；同級初次合法候選用共享LCG19。低威脅近＋高威脅遠、原鎖低而高威脅才進，原生各24/24先打高，F76各0/24；只改強弱優先改良這些但同級初次47/96原生會換、網頁0/96，不能因此發布不完整規則。保留同級合法舊靶、原靶死亡、威脅與射程；四席攻/守、空地、建築是否能攻擊分清。
- **T03 P1 砲塔飛行與落點**：穩態方向控制光砲／地下多已對，孢子52個內37一致、其餘受砲口朝向差1～3F；F77已包含地下菌落的定點命中效果座標修正，不是移植所有警戒、出手或彈路。原地圖兩種異形塔的舊 OpenBW 購塔試驗曾因相容層扣500但沒建出，不能當原作真的吞購塔。實際原圖合法地形、位置和新購入後的第一群敵人須待真環境重新核。
- **T04 P2 付費修復／塔之外原圖能力**：5000礦維修（v6-28）只修本席活建築，無復活、無自動修盟友；原圖站旗有礦時可重複扣費、未限制滿血。網頁不夠礦或無修復效果不扣、現AI不可擅自用。「沒效果不扣」「AI不能自己用」部分源於網頁設計／混合決策，應列來源並詢問是否與目前原作優先有衝突，而非永久禁止。其他核心、基地勝負、清盾Havoc／視野/菌毯問題分案。

來源：[2009 主城／砲塔][source]、[購塔限一次][tower73]、[源武器相位研究分片][towerzip]、[v6-76地下菌落][fidelity76]、[建築修復][repair]。

## 8. P0～P3：重播、多人、迷霧及不同裝置

| ID | 截至現況 | 下一步／優先 |
|---|---|---|
| R01 #76 跨端精確重播 | 12-18前後的Node 20.18.0與Chrome 159 Metal獨立驗收基準26列曾有8摘要/6事件數不符；同局Chrome 8133步、Node 8550（兩者勝方恰同不能泛化）。現版43份歷史重播驗收通過與#76跨引擎一致是不同測試，問題未因發布v6-76關閉。 | **P1** 逐步追首次分岔：浮點atan2/sin/cos/hypot、排序、物理、事件及RNG，先不放寬嚴格斷言或更換舊摘要；若正式採不同平台各自重播，必須標示引擎和版本。 |
| R02 玩家實測與時間差 | 12-22 Mac Studio M4 Max 種子3960047096/F67，原紀錄23523步13:04.1；Linux回播23232步774.4秒，差約291步／9.7秒。診斷第一處在123；調整部分三角計算與hypot後前700步一致，不等於修整局。這個是重跑差異，另有畫面時間戳區間問題待查。 | **P1** 保留原紀錄不覆蓋，定義選席、開始、暫停、勝負顯示的時間錨點。以同seed/同指令比較實際原重播、不同瀏覽器與寫入時間和場上部隊數，不把現實10秒差說成玩手機FPS。 |
| R03 工程下載、匯入、快取 | v6-49下載上移；Claude #81 本機verifyRecord，Worker檢格式/種子/席/步/摘要，可取消且4MiB/54,000步上限；v6-67前後研究證實暖cache曾讓新格式用到舊Worker依賴。舊入口在v6-76驗後保留。 | **P1/P2** 版本化整條依賴圖，再測warm cache、離線、重開、手機實際選檔、正常/錯誤大檔，對照舊格式依當年引擎；不能因同一靜態頁名就相信載入版本。 |
| R04 #4 裝置效能 | 已有雲端Node CPU/Shader／Chromium 行為、兩畫質、自動回退與視窗切換；尚未測實體低階Android、手機Safari/Chrome、Mac Studio全部比較。使用者要求多人時的高峰負載仍重要，即使真人未急。 | **P1/P2** 定兵量及分布曲線（250/400/600/900及自然四席），每幀時間分模擬、繪製、音效、PSR與載入，draw calls、三角面、材質／貼圖成本、GPU/CPU、HUD可讀性及實際觸控，分高畫質/標準、畫面旋轉/暫停。每個平台能用適當瀏覽器驗；不可冒充手機實測、不可用不支援SwiftShader阻擋整個工作。 |
| R05 #1／#2 真人四席同步 | 離線一玩家三AI與觀戰有完整勝負，固定步命令歷史和本機驗證已有；兩／四端同時操作(競爭礦量、時間先後)、延遲、重送、離線重連、主控端/快照與仲裁未整體驗。 | **P3 實作暫緩**（12-19玩家真人不急），先效能、資料與局部同步模型測例，不開服務端或新真人房間。確定後再評鎖步或權威端；不得用本機的摘要等同真聯機。 |
| R06 #3 戰爭迷霧 | 己／盟購兵意圖可見，敵方只見成交，已有購兵區遮罩與 #75 visibleShopEvents 事件過濾測試（未接畫面/傳輸各層）。 | **P2設計與驗證、P3聯機實作**：兩隊兩席畫面、敵方選席前／選席後、敵己變換、買兵意圖、餘額、花費、等待、失敗、殘留提示、匯出或傳輸中是否洩漏。未定義完整戰場視野；不因前端藏字就稱安全。 |
| R07 新手與無障礙 | 早期 DEV07 的新手試玩/指引待驗，已有預備畫面改善、敵我色徽記、標準/高畫質及血條／事件紀錄兩開關。 | **P2/P3** 量初次選席、第一筆購兵時間、理解小人站旗和取消；檢四方向相對高度、色覺、長名稱、縮放或放大系統字、觸控可點區、背景遮擋。是否加引導另定。 |

主線交接：[STATUS][status]、[12-19首跑][handoff]、[#76][issue76]、[#1][issue1]、[#2][issue2]、[#3][issue3]、[#4][issue4]、[跨端時計包][replayzip]與[快取回歸包][cachezip]；不要把舊「實體瀏覽器未驗」欄誤讀成所有雲端測試皆未做。用戶實測可補樣本，不擅自接觸他的私有裝置。

## 9. P2：介面、3D美術、音訊及後續可做項目

| ID | 已發布基準 | 下一步 |
|---|---|---|
| UI01 購兵與消費 | v6-53～59 的礦不足約23%深色透明、買得起低彩肉粉底，礦不夠仍可選購等待；當前只亮一種兵，無左側直線，再按原取消流程退旗旁。上方六鍵兩列居中，不是永遠固定原32px／38px／40px。一般手機 v6-58最低上31.2、下33.6 CSS px（80%響應原則，可由文字撐高）；v6-59修正字級跟介面縮放，保留比例1時名稱11、明細9px及窄版例外。 | F77含待發已在玩法中，逐一確認付款但部分待發、真的部署批次、再次點擊取消的是未付款意圖而非已付兵；介面需清楚區分等待、已付款、已派出，通知不得洩漏敵方資訊。 |
| UI02 預備、回饋與視線 | 預備畫面舊48礦移除，選席0起始；只顯甲乙不預認敵我；保留觀戰與署名。成功買兵短青金掃光＋援軍提示，選中/等礦/失敗不亮。v6-49去ㄇ形發兵門與灰管架。 | 改畫質、切席、短手機、待發、遊戲結束、光敏偏好/低效能方式；保持文字清楚、不佔用過大的WebGL特效、不讓手機點線誤選女武神。 |
| UI03 個人視角及軌道背景 | v6-59個人近景49°→55°，其他視角不動；保護購兵欄與塔投影。v6-60對三款有地表背景以約5%等比裁取樣、中心特徵上移2.4%畫高，沒有模糊。v6-51/52四款環景，三款地表8分鐘/圈、星雲12分鐘，固定視覺時鐘與雙畫質同速、橫向連續。 | 四席／各畫幅測視線和貼圖接縫、畫質切換相位、實體手機速度及長時間無模糊；過大的貼圖讀取需量實際載入。美術旋轉不應更動對局時計。 |
| ART01 單位與場景 | 原創科幻3D兩畫質，巨人兩天線與一代輪廓（桌遊天線只是美學參考、非2009原圖證據）；標準724、高1180三角面，四席背景與介紹圖卡；3D_Assets素材可再利用。 | 可依清晰原作形象與角色識別逐兵校對、調暗/色覺、材質與LOD；不把純視覺修改當作碰撞框變更，也不從其他專案不明版本回拷正式遊戲。在性能測試新素材／光影下保持源物理。 |
| SFX01 戰鬥音效 | v6-35同類同區80ms節流、六聲部、普通過期100ms或較早兩個步不補；本區最後一隻死亡／塔失守／本席能力優先；v6-36鏡頭內優先，不因UI覆蓋壓低鏡頭內音效。原創短聲，舊入口維持舊流程。 | 625隻控制中開/關音效未解釋密集模擬慢，仍要手機實測Web Audio負載、聲部、鏡頭換區、重要提示和終局靜音；不把播放數增加誤解為重複出聲。 |
| SFX02 背景音樂與素材管理 | 現行授權素材表、署名及背景音樂開場／激戰兩階段已保留，若全解碼失敗可停止。不新增不明來源音樂或拿原作錄音替代。 | 過去選曲與回退規則個別來源不明，不作為使用者永遠否定其他原創音訊方案的依據。檢查現行合法授權、原創短聲、行動裝置載入／靜音、音效與遊戲無關的牆鐘，與對局結果分離。 |

連結：[UI53][shop53]、[快取55][shop55]、[預備57][prep57]、[高度58][shop58]、[文字/55度59][shop59]、[視角60][orbit60]、[背景51/52][orbit51]、[巨人][regen]、[音效35/36][audio35]、[音樂素材表][music]、[相關3D資產repo][assets]。

## 10. 建議實際開發順序（排除既有三條密集線的優先排程）

1. **P0 先恢復來源及可重跑環境**：原圖和正版資料的來源、雜湊、相容層問題，不得由資料遺失改寫為永久限制；留存數值、原始逐幀、現版與歷史重播。確定可跑或誠實註明不足。
2. **P1 巨人＋一般索敵/起手**：C01/C02/C03，實體砲座、可見列表、前16以及持續指令的證據較強，適合逐項源對照；需要保留共享命令時鐘與實際取靶語意，而不混入已密集研究三條線。
3. **P1 砲塔警戒、精確出膛與投射物**：T01/T02/T03。名義數值已對、確定存在真射擊與索敵相位差，可先獨立實驗；F77地下菌落外觀落點已修不重做。
4. **P1 經濟／買兵相位**：M01/M02/M04，先確定資料可得與原圖觸發續行，不先改礦率／獨立時計、不犧牲已付款公平性。M03 另案研究主線卡頓。
5. **P1/P2 裝置效能與重播**：E01–E06、R01–R04，新舊版壓測同軸圖、最近鄰與安全區域過濾、第一個跨端差異和真實手機／桌面對照，保留雲端限制。未有穩定 Worker、完整LUT或空軍整數鍵證據不硬發。與原作確切玩法修正是兩個不同發版理由。
6. **P2 空戰排斥、塔以外能力、AI/UI/美術/音訊**：C04～C09、M05、T04及UI01～SFX02，細分機制、共同平台驗證。空軍排斥屬P1功能相容研究，但其鍵形態效能較低優先；若能獨立確認原生規則可先進。
7. **P3 真人四席、本機驗證以外的傳輸、完整迷霧，及需要使用者決定的功能**：保留[#1][issue1]、[#2][issue2]、[#3][issue3]，先規劃、不把暫緩變取消。一旦正式真人上線，跨端一致、資料可見性、重送與斷線將是前置驗收，不能沿用「目前未急」當免驗。

三條目前密集研究刻意不在以上列表展開：[前版12-25總里程碑][milestones] 及備份 [ASTRA 追蹤索引][astra] 有專案原理與早期各輪結果；[第五輪 Astra/Sol 完整結論][round5] 及 [購塔前置條件補充][purchasegate] 是截至目前最新的交叉依賴記錄。與出兵、索敵、整數距離、地面碰撞或空軍物理交叉時先閱讀它們的邊界、勿重複跑相同純量試驗。

## 11. 每次階段結案與正式版驗收建議

- 寫明台灣日期、提出者／決策來源、實際提交SHA/玩家版/重播格式、來源地圖SHA／相容層、Node／OpenBW／瀏覽器／渲染環境、樣本與失敗反例、下一步和狀態。
- 規則變更與不改行為的效能優化分別比較；舊格式依舊規則重跑，完整事件順序、命中/礦帳/單位ID等不可只看勝方。
- 體感與圖表同樣重要；可用配對圖呈現 P50／P95、FPS與欠步、負載時間點；不把純模擬數字當裝置實測，不因舊候選失敗禁止所有後續研究。
- 具備可公開權限的研究文件、資料及原創試驗腳本可上傳、驗證GitHub合併與正式入口；受限素材依授權處理。只有涉及合法原始遊戲資料可用性阻礙時先列範圍，不宣稱原生已重跑。

[air75]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/air-weapon-followup-v675/README.md
[archive]: https://github.com/xdxd-lab/battle_craft/tree/ecedc83e5bf41233ee9168896367976e4446f894/research/archive-20261225
[archon71]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/archon-v671/README.md
[assets]: https://github.com/xdxd-lab/3D_Assets
[astra]: https://github.com/xdxd-lab/battle_craft/blob/ecedc83e5bf41233ee9168896367976e4446f894/research/archive-20261225/ASTRA-FOLLOWUP-20261226.md
[audio35]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-35-COMBAT-AUDIO.md
[audio36]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-36-COMBAT-AUDIO-FOCUS.md
[bot]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-7-BOT-TACTICS.md
[cachezip]: https://github.com/xdxd-lab/battle_craft/blob/ecedc83e5bf41233ee9168896367976e4446f894/research/archive-20261225/archives/BC-replay-warm-cache-20261224.zip
[cadence30]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-30-ATTACK-TIMING.md
[center]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-44-CENTER-PRIORITY.md
[clock]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-25-CLOCK-RECOVERY.md
[collision]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-45-LOCAL-GROUND-COLLISION.md
[decisions]: https://github.com/xdxd-lab/battle_craft/blob/ecedc83e5bf41233ee9168896367976e4446f894/research/archive-20261225/archives/BattleCraft-決策來源稽核資料.zip
[deploy74]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/lossless-deployment-v674/README.md
[dev]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/DEV01-DEV02-SLICE.md
[distzip]: https://github.com/xdxd-lab/battle_craft/blob/ecedc83e5bf41233ee9168896367976e4446f894/research/archive-20261225/archives/BattleCraft-v676-distance-comparison.zip
[fidelity70]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-70-SOURCE-FIDELITY.md
[fidelity76]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/scarab-fidelity-v676/README.md
[goliathzip]: https://github.com/xdxd-lab/battle_craft/blob/ecedc83e5bf41233ee9168896367976e4446f894/research/archive-20261225/archives/BattleCraft-F75-Goliath-Warbringer-Targeting.zip
[halo72]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/halo-cap-v672/README.md
[handoff]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-DOT-HANDOFF-20261219.md
[income42]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-42-BASE-INCOME.md
[issue1]: https://github.com/xdxd-lab/battle_craft/issues/1
[issue2]: https://github.com/xdxd-lab/battle_craft/issues/2
[issue3]: https://github.com/xdxd-lab/battle_craft/issues/3
[issue4]: https://github.com/xdxd-lab/battle_craft/issues/4
[issue76]: https://github.com/xdxd-lab/battle_craft/issues/76
[layout]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-46-BASE-LAYOUT.md
[main]: https://github.com/xdxd-lab/battle_craft/tree/a409d44f623527cd03daec7b0489be03a986a64f
[manifest]: https://github.com/xdxd-lab/battle_craft/blob/ecedc83e5bf41233ee9168896367976e4446f894/research/archive-20261225/MANIFEST.json
[milestones]: https://github.com/xdxd-lab/battle_craft/blob/ecedc83e5bf41233ee9168896367976e4446f894/research/archive-20261225/MILESTONES.md
[min35]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-6-SPEED-INCOME.md
[min75]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-8-BONUS-INCOME.md
[minzip]: https://github.com/xdxd-lab/battle_craft/blob/ecedc83e5bf41233ee9168896367976e4446f894/research/archive-20261225/archives/BattleCraft-2009-trigger-economy-phase-addendum.zip
[music]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-MUSIC.md
[names]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-UNIT-NAMES.md
[oldlocal]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/archive/local-workspace-20261128/CLAUDE.md
[orbit51]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-51-ORBIT-DRIFT.md
[orbit52]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-52-SLOW-GROUND-ORBIT.md
[orbit60]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-60-ORBIT-PITCH.md
[pause]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-26-SAFARI-PAUSE.md
[perf62]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-62-COMBAT-INDEX.md
[perf63]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-63-SPATIAL-KEYS.md
[perf64]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-64-ACQUISITION-SCREEN.md
[pixels31]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-31-PIXEL-COHERENCE.md
[play]: https://xdxd-lab.github.io/battle_craft/dev02-four-seats/battle_craft-v6-76.html?release=676
[powers]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-SPECIAL-POWERS.md
[pr100]: https://github.com/xdxd-lab/battle_craft/pull/100
[pr101]: https://github.com/xdxd-lab/battle_craft/pull/101
[pr102]: https://github.com/xdxd-lab/battle_craft/pull/102
[pr103]: https://github.com/xdxd-lab/battle_craft/pull/103
[pr17]: https://github.com/xdxd-lab/battle_craft/pull/17
[pr22]: https://github.com/xdxd-lab/battle_craft/pull/22
[pr24]: https://github.com/xdxd-lab/battle_craft/pull/24
[pr26]: https://github.com/xdxd-lab/battle_craft/pull/26
[pr27]: https://github.com/xdxd-lab/battle_craft/pull/27
[pr28]: https://github.com/xdxd-lab/battle_craft/pull/28
[pr29]: https://github.com/xdxd-lab/battle_craft/pull/29
[pr30]: https://github.com/xdxd-lab/battle_craft/pull/30
[pr32]: https://github.com/xdxd-lab/battle_craft/pull/32
[pr35]: https://github.com/xdxd-lab/battle_craft/pull/35
[pr52]: https://github.com/xdxd-lab/battle_craft/pull/52
[pr53]: https://github.com/xdxd-lab/battle_craft/pull/53
[pr54]: https://github.com/xdxd-lab/battle_craft/pull/54
[pr58]: https://github.com/xdxd-lab/battle_craft/pull/58
[pr75]: https://github.com/xdxd-lab/battle_craft/pull/75
[pr88]: https://github.com/xdxd-lab/battle_craft/pull/88
[pr89]: https://github.com/xdxd-lab/battle_craft/pull/89
[pr90]: https://github.com/xdxd-lab/battle_craft/pull/90
[pr91]: https://github.com/xdxd-lab/battle_craft/pull/91
[pr92]: https://github.com/xdxd-lab/battle_craft/pull/92
[pr93]: https://github.com/xdxd-lab/battle_craft/pull/93
[pr94]: https://github.com/xdxd-lab/battle_craft/pull/94
[pr95]: https://github.com/xdxd-lab/battle_craft/pull/95
[pr96]: https://github.com/xdxd-lab/battle_craft/pull/96
[pr97]: https://github.com/xdxd-lab/battle_craft/pull/97
[pr98]: https://github.com/xdxd-lab/battle_craft/pull/98
[pr99]: https://github.com/xdxd-lab/battle_craft/pull/99
[prep57]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-57-REINFORCEMENTS.md
[probe]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-29-PROBE-CURVE.md
[regen]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-48-REGEN-AND-GOLIATH.md
[repair]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-28-BUILDING-REPAIR.md
[replayzip]: https://github.com/xdxd-lab/battle_craft/blob/ecedc83e5bf41233ee9168896367976e4446f894/research/archive-20261225/archives/BC-replay-clock-precision-20261224.zip
[residual]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-69-DEFEAT-RESIDUAL.md
[shop53]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-53-SHOP-AFFORDANCE.md
[shop55]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-55-FRESH-SPENDING.md
[shop58]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-58-RESPONSIVE-SPENDING.md
[shop59]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-59-SPENDING-TEXT.md
[source]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-SPEED-2009-SOURCE-NOTES.md
[sourcehash]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/battle_craft-scx-checksums.csv
[spawn49]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-49-SPAWN-AND-RECORD.md
[stats13]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-13-SPEED-STATS.md
[status]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/STATUS.md
[tech]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-SPEED-2009-TECH-TREE.md
[tower73]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/tower-once-v673/README.md
[towerzip]: https://github.com/xdxd-lab/battle_craft/tree/ecedc83e5bf41233ee9168896367976e4446f894/research/archive-20261225/archives/parts/BattleCraft-F76-tower-source-cadence-and-geometry-research.zip
[trio]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-47-TRIO-CALIBRATION.md
[v60]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-0-RELEASE.md
[v624]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-24-TIMING.md
[v64]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-4-WEAPONS.md
[wait50]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-50-NO-LOCAL-WAIT.md
[workers]: https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-PARALLEL-TARGET-20261219.md

[recovered]: https://github.com/xdxd-lab/battle_craft/tree/2e975d6c2a1e66c4c3fbdd933aaaa366a6a1a8ec/research/archive-20261225/archives/recovered-20261226
[round5]: https://github.com/xdxd-lab/battle_craft/blob/c02c099b1f7fc9a5b66ab5d031bb061258c22eed/research/archive-20261225/archives/astra-followup/ASTRA-SOL-ROUND5-20261226.md
[purchasegate]: https://github.com/xdxd-lab/battle_craft/blob/ecedc83e5bf41233ee9168896367976e4446f894/research/archive-20261225/archives/astra-followup/SCARAB-PURCHASE-CONTROL-GATE-20261226.md
