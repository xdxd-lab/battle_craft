# 《十字對衝》受擊通知、實際指令與換靶時間：Astra Ultra 深入研究
台灣 2026-12-26；固定正式 v6-76／F77 a409d44f623527cd03daec7b0489be03a986a64f；固定 OpenBW 4b046d5f65302b10cb0a745f0fecd37ec85b20a8。**正式版未改，僅研究候選。**

## 來源分層
1. 原生新測為 OpenBW 真 on_unit_damage、update_unit_values、execute_main_order、attack_unit_reacquire_target、AttackMove movement 與真 order queue，配合已保存 U/W/P 物件欄位與合成位置、狀態、命令。研究 header 只將 order_AttackUnit 在原生重判之後截斷，避免需要原遊戲動畫及路徑；不宣稱原生真正發射或完成移動。沒有原2009附件/暴雪客戶端的新實跑。
2. 歷史真同系 SPEED/OpenBW 早先合法研究資料的32組 #47 通知開關對照獨立重算，非新的2009樣本；不把自殺蟲特殊行為套所有兵種。
3. Web為 F77 真四席AI遊玩固定快照及候選真實出手、傷害及移動，不是原版準確率。沒有重新取得 MPQ/SCX 或遊戲影像音樂。

## 一、新原生因果：通知不等於立即換靶
兩組各25,920配對（51,840臂×10幀；合計1,036,800列逐幀資料），只改是否呼叫真受擊回呼。第一組鄰兵在(70,70)側、舊 order_target/auto_target 初值一致；第二組鏡側(-70,-16)，拆開記憶初值（原命令有但auto空，auto有但order空，兩者皆有）。控制位置、倒數、ready、兩來源、owner、可見位元；兩組均用真原生 order 分派，非真實2009場數。

| 控制 | 受害者auto改 | 受害者實際order target改 | 鄰兵auto改 | 鄰兵實際order target改 |
|---|---:|---:|---:|---:|
| 第一組25,920對 | 12,816 | 1,412 | 4,320 | 0 |
| 第二組25,920對 | 16,992 | 444 | 11,232 | 768 |

第二組鄰兵通知欄改但命令靶不改10,464/11,232。所有首換靶分歧均於真order分派時，ready=false對照0、盟席不同owner鄰兵0。不能一律讓附近部隊集中打來襲者。
- **同幀內先後重要。** OpenBW process_frame 先 update_units，後 update_bullets（[13101–13103](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L13101-L13103)）；通常投射物到達在所有主命令之後，需要下一 eligible order phase。但近戰 [opc_attackmelee 14883–14886](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L14883-L14886) 在單位iscript 同步 [melee_deal_damage](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L13746-L13754)→weapon_deal_damage→on_unit_damage。若來源先輪到，後續受害者或同席鄰兵有機會本幀改。控制安排回呼在兩單位更新前/之間/後，沒有宣稱原生動畫已重現。
- 第一組更新前timer0有164對受害者同幀改；回呼更新後同幀0、部分到+9F才改。第二組鄰兵在回呼位於兩者前、或兩者間且自身timer0，各96對同幀改；兩者更新後同幀0。相位和 ready 都不能忽略。
- 同幀來源 B/C 倒序12,960配對：首組受害者暫存變1,440、最終靶602，鄰暫存1,152、最終靶0；鏡側第二組受害者暫存1,728／最終靶336，鄰兵暫存1,728／最終靶768。**無回呼控制在AB/BA下最終靶均不變。** 第一筆來源合法且保持良好舊auto條件時，第二筆不必覆寫，不能一律取最後攻擊者。
- 15種一般形式的原生AttackUnit控制（含#54時鐘例外）；web候選排除巨人砲座、掠奪者、自殺蟲、異形蟲，留它們獨立研究。可見位元人工設定、reveal=false，因此非真原圖視野。幾何准射/含煞停保留分欄，**不是原生出膛**。

## 二、真正 AttackMove 行軍命令的原生隊列控制
新增1,728配對，使用真 order_AttackMove / order queue（不是手寫模型），只觀察臨時轉令及回復的隊列。
- 731對轉令時間差；**712只有通知臂變為AttackUnit，全部同owner**。576來源在一般索敵圈外、394轉令時主搜尋鐘仍未到、712/712 queue 保留原 route waypoint(2004,1248)的AttackMove。
- 其中180 recipient 對來源武器域不合法，卻先暫時接受臨時AttackUnit；原生 attack_move_movement 先檢查 enemy、invincible/hidden/undetected，而非全部武器域。後續AttackUnit須重新合法性檢查，不能把轉令當准射。此控制只到命令切換與恢復隊列，沒模擬其後真行軍。
- 來源：[AttackMove movement 2709–2741](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L2709-L2741)、[AttackUnit reacquire 2743–2782](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L2743-L2782)、[4807–4825](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L4807-L4825)、[命令啟動16893–16931](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L16893-L16931)。

## 三、歷史真正同系 SPEED，獨立重算而非本輪原圖新跑
BattleCraft-F76-Scourge-state-results.zip source-scene-summary.csv：32對 #47 通知開／關（不是所有普通兵原生樣本）。
- 125/56真發射、112/32實際扣血、16/32敵死亡。31/32對發射增加、32/32命中增加、16/32擊毀更少，沒有擊毀更多者。選中不同威脅/HP來源，絕非更多次發射必比較好。
- 188同席鄰近通知、96次實際捷徑（均在一般索敵外）、80次主鐘仍未到。驗證受擊通知為獨立入口，但非重做自殺蟲；原先特殊線保持另案。
- 歷史包和輸入表 SHA見 native-summary.json；另一個歷史平地bc-attackmove-rephase.zip 110,880列記錄，非重新跑亦沒有專設受擊因果。

## 四、F77從新自然混戰固定實際受擊窗口
六個新種子4021、11003、17027、24121、31051、40111，真四席AI正常出兵，各2,400步，共14,400步。stock和純觀測版逐步digest及有序事件完全一致。前輪 damageUnit helper只涵蓋部分武器，本輪亦記直接 applyDamage：
- 真傷害結算32,107次：直接22,076、helper10,031；30,277有活著敵方移動來源，來源不在活群1,371，同盟傷害459，未看到來源轉控。候選保守排除後三類；塔專用攻擊另外有函式，非本輪。這是F77實際事件分布非原生接受率。
- 每種子事先按多來源multi、近遠同在mixed、同時同席盟席ally、舊鎖定lock、來源超武器距far、同席same、first挑首可用，距上個窗口≥85步。共42固定快照，每種子7，不根據候選勝負挑選。每臂跑102步正常AI/移動/出手/受傷。記憶初始空，沒有聲稱還原開窗前的原生狀態。
- 一般候選僅收一般receiver通知，按同owner ±96整數方框、舊auto合法性/含煞停條件，狀態仍符合時於指定相位代理評價。保守保留正在windup的fight.target；這**不是**原生 ready 的完整等效。不修改武器真射程、傷害、出兵付費公平、發礦或路線程式，也未搬整套source queue。接收時不改foe；web當步先規劃後受傷，最早後續有引擎幀才變；原生近戰單位順序特例此候選不會假裝重現。
- stock之外七臂：eager（不等普通9F代理，仍有引擎幀，合法/舊靶/起手限定），phase（web活單位插入序代理0..7/每150F重派、主節拍9F），phase4（相位額外+4），direct-only（phase但不通知鄰兵），no-halt（phase但不加煞停），latest（phase故意最近通知取代），team-neighbor（phase故意盟席也通報）。後兩是反向控制，不是推薦。
- phase proxy並不知道原生可見列表建築原順序、死亡/轉送、真order activation，不能把代理時鐘說成原生證明。

## 五、全部42×8網頁臂完成：通知與原生差異有實際遊戲影響，尚未達到可發布
336個網頁回合窗口、各102步，共34,272步；其中42正式基線（4,284步）、294候選（29,988步）。正式窗累計8,881個shot/launch/suicide出手事件、845,326.91總血盾扣損。各模式對照同一組快照，未宣稱手機FPS或原版準確率。

| 候選 | 候選改選次數 | 真出手事件數淨差 | 真出手事件序列有差窗口 /42 | 傷害總量淨差(血盾) | 傷害事件序列有差窗口 /42 | 死亡數淨差 |
|---|---:|---:|---:|---:|---:|---:|
| 不等代理相位 | 21,537 | -17 | 42 | +1,478.56 | 42 | +6 |
| 相位0 | 4,578 | +54 | 42 | +7,398.71 | 42 | +6 |
| 相位+4 | 4,506 | +58 | 42 | +6,915.99 | 42 | +6 |
| 僅受害本人 | 177 | +2 | 19 | +868.89 | 20 | -1 |
| 不計煞停 | 4,575 | +65 | 42 | +7,229.97 | 42 | +4 |
| 故意最近筆覆蓋 | 4,438 | +82 | 42 | +6,756.98 | 41 | +13 |
| 故意跨盟席 | 4,799 | +55 | 42 | +7,275.30 | 42 | +8 |

**可核對的效果：**
- 每次查詢即評價通知21,537次，加入相位0代理壓到4,578次（不是全部實際出手）。相位0只有82次改選當下已在真武器範圍，268次只在煞停餘量內，更多是追擊移動而非當下可打。相位0的不同通知/actor/來源時間鍵1,794組，72組在30個web步內觀到同一actor真正shot事件對同一目標，71組更在45步內有後續對同一目標傷害。這是關聯的原始事件配對，不能對仍在飛行的既有子彈作唯一因果歸屬。shot有明確to時才配對，多段launch不補猜。
- 只用相位0的真正出手事件對 stock 有1,970筆候選獨有、1,916筆stock獨有，淨值+54掩蓋了很多事件順序與對象改變；傷害事件2,407/2,281筆獨有亦不可單看淨差。 42/42窗口有實際位置、狀態與傷害事件分歧。位置差是共同活物件每步距離偏差累加約308.5萬原圖尺度px，其中通知實際改選的actor 149.1萬px，非實際行軍長度。
- **只差代理初始相位4** 即42窗中40場真出手總數不同、40場傷害量不同、28場死亡數不同，24場首個分歧時間不同。這證明想直接搬「幾幀查一次」不足，仍須原生visible slot、真正 ready/接受命令、route queue、直接近戰和晚到飛彈於單位更新序中的先後。
- 只通報受害者、不通知鄰兵：177次改選、28/42狀態不同、19/42真出手事件不同、20/42實傷事件不同、出手淨+2。相位0比它大很多，顯示鄰同席回呼對集團移動而非只對受害者有廣泛影響。刻意錯誤的盟席臂有607次跨owner通知，正確同owner臂0；刻意最新筆覆蓋臂同一tick覆寫14,227次、phase正確保留648次。即使錯誤控制死亡更多或出手更多，也不是忠於來源的理由。
- 動能控制：保留實射程不變，去掉煞停概念後總改選4,575（phase4,578）且只含煞停268→0，真出手淨差+65（phase+54）；不可把總次數近似當成個別位置或源條件完全等價。
- 代表固定 witness 4021-334-lock 中，受擊tick334，候選phase在337（源F267，通知F265）令第8號刺蛇開始追第45號目標（框距165，射程160，halt0），所以不是直接准射。保存該個體和同一份stock路徑/foe、shot與損傷紀錄（web-witness.json），路徑不同，即便兩臂該個體最後各有2個傷害記錄，也不能將路徑改變當成一定增加傷害。

**另一路條件交叉：** 從窗口實際F77前一步座標挑77個受害／鄰兵完整 local finder 小群（跳過特殊receiver88、候選過密不能裝合成fixture102、上限23；非全群樣本），供真OpenBW回呼/reacquire元件。ready兩態各有154個回呼 on/off 對，使用F77當時速度proxy：124對通知欄改，15對 order靶改，ready0及他席0。只把actor速度/移動flag清零，6對含煞停包絡有差而上述15對靶差保持。本結果來源位置是真F77，速度旗標、原生可見索引歷史、完整native地圖等仍非真原生場景，因此不是同一局兩邊完美配對。條件sourceRealGate於 native-natural-motion.csv 已用「暫存真正來源指標」獨立驗，不用其他舊靶/武器混算。

**回歸與決策：** no-op observer在舊43份回放、四個種子3,200步6,083有序事件全相符。本輪候選故意改行為所以真窗會出現分歧，未改正式版；不將「總傷害/死亡提高」作效能或忠於2009的證據。我推薦下一步只實作可被獨立開關的「受擊生成通知、依真 owner 與 finder、保留有效auto記憶」，先把 AttackMove 轉令/回程隊列與真正 order readiness、兩種受擊時序分階段接上；待原附件及合法資料恢復，使用源/網頁同一輸入條件測混合近遠集團、同席/盟席、多來源、實際釋出與路徑，再決定是否進版。現在不做立即群體換靶，也不單照相位代理或移除煞停。


## 六、復現
本包只有研究腳本、衍生type-input/speed-P、固定快照與研究記錄，不含原遊戲資料與完整source樹。用合法已有公開pin。進入還原目錄：
    python src/prepare.py --openbw /path/OpenBW-4b046d5 --web /path/battle_craft-a409d44
    g++ -O2 -std=c++17 -DNDEBUG -include limits -I/path/OpenBW-4b046d5 -Isrc src/native.cpp -o native
    ./native | gzip -1 > results/native-phase.csv.gz
    # native-neighbor.cpp、native-route.cpp 同法編譯輸出相應gz
    node src/web.mjs capture
    node src/web.mjs branches
    gzip -1 results/branches.jsonl
    node src/natural-fixtures.mjs
    # native-natural.cpp 與 native-natural-motion.cpp 同法編譯，輸出相應 results/*.csv
    python src/summarize_native.py --archive /path/prior/research/archives
    STOCK_REPO=/path/battle_craft-a409d44 node src/parity.mjs
    python src/web-summary.py
可從已保存windows直接 branches，毋須重選留出。prepare.py產生研究header，只有 order_AttackUnit 在真reacquire後截斷以隔離元件；AttackMove為原函式。原始提交未改，無完整合法2009來源不發布動態候選。
