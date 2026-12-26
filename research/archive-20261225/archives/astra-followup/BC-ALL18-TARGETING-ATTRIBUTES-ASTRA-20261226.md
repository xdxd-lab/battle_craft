# 十字對衝｜全 18 購兵種索敵與物件屬性稽核（Astra Ultra）
台灣 2026-12-26；正式 v6-76／模擬 F77。這份是靜態屬性重新核對、來源程式分析與新實驗規劃，**非新增2009原生對局，正式版未改**。Sol 的本輪新元件實驗另交，不把計畫冒充實測。

## 1. 來源層級

- E1：[OpenBW 固定提交 4b046d5](https://github.com/OpenBW/openbw/tree/4b046d5f65302b10cb0a745f0fecd37ec85b20a8)；第三方相容引擎，不等同暴雪2009 client。本文原生行號均屬該版。
- E2：历史實測衍生資料：12/24 BattleCraft-v668-18units-combat-coefficients.zip，SHA256 75e17fd5754a99ee038e9c312f32474e03c37a32f3883c3b241a804167b73782。當時合法載入 stock DATA 與同系 SPEED SCX，取得 U/W/P 衍生表。同系圖 SCX SHA256 732e54aeae8d47257105a4d735f4fb30be4951b362587c42c19e3bf968de324f，UNIx 雜湊和原附件的舊摘要一致；TRIG 並非全部一致，PUPx／UPGx 未重抽原附件。此輪只有舊表，不重取得原生素材。
- E3：實際正式網頁 [a409d44f](https://github.com/xdxd-lab/battle_craft/tree/a409d44f623527cd03daec7b0489be03a986a64f) F77；以 Node 匯入 kindFor、weaponOf、reachPx、motionFor、SOURCE_ACQUIRE_TILES 等實際 export，不以早期版本或註解猜值。
- E4：規則推導／合成測例規劃；例如18×18靜態可選性推演，不能稱為324個原生對局。

## 2. 真正執行的比對
audit.py 核對舊 ZIP 和9項衍生表 SHA256；從原生 enum/flag 定義、stock/speed-U/W/P、unit-matrix、正式 F77 config 匯集欄位。生成 results/unit-attributes.csv 及 JSON、weapon-modes.csv、observer-target-baseline.csv、unit-checks.csv、audit-summary.json、web-current.json。本包不含原始 DAT、MPQ、SCX 或任何遊戲圖音素材。
- 18/18 身分ID、14英雄/4普通、空地合法域、flying 旗標、有效索敵、判定框、HP/有效盾/有效甲、傷害體型、回血旗一致。
- 27/27合法武器模式（22武器ID）的有效名義射程、ID、基傷、傷害型相符；飛螳B是彈跳，底層N；普通名義冷卻25/25，另2特殊不能一起比。#81 的武器 #82 是舊 probe **明示補抓聖甲蟲 payload**，不是母體普通地武器指標；#47 自爆名義冷卻1經普通函式限最低5，也非每5F可重複發射。全部27個武器模式的 min range=0。
- 18種實購ID 的 stock 與同系圖有效 acquire 值相同。61種起始升級、四席共244/244亦用 archive PUP衍生表與 F77 實際 speedStartingLevel 函式重新比對一致（非原附件重新取樣）。可買種類旗標：18均可移、可轉（不是逐幀實際狀態），8飛行、9 organic、8 mechanical、1 robotic（且 mechanical）、6自然回血、3能量、2可鑽地；沒有 worker/building/detector 旗。不把能力旗標冒充本局有技能按鈕。#21 有未命名0x200、#44 有0x1000000、#76 有未說明語義 flag_100，留待查，不宣稱無關。
- 舊 U 欄 acqBaseTiles 是已由 OpenBW 初始化後的值（先 max(DAT, floor(weapon range/32))，再實際英雄/科技增量），未初始化原始欄目前未知。

### 原圖像素基本表（1格32 px）
|兵種／實購ID（H英雄，N普通）|移動域|視距 / 索敵 px|地/空有效射程 px|LTRB|運動型及旋率|
|---|---|---:|---:|---|---|
|陸戰隊 #20 H|地|224 / 160|160/160|8/9/8/10|iscript步態；旋率40|
|重騎兵 #78 H|地|256 / 192|192/192|15/15/16/16|iscript步態；旋率40|
|飛螳 #55 H|空|224 / 96|96/96|22/22/21/21|慣性型；旋率40|
|刺蛇 #53 H|地|256 / 160|160/160|10/10/10/12|iscript步態；旋率27|
|破壞能 #76 H|地|256 / 96|64/64|16/16/15/15|慣性型；旋率40|
|死靈式戰機 #21 H|空|224 / 160|160/160|19/15/18/14|慣性型；旋率40|
|末日巨獸戰巡艦 #28 H|空|352 / 192|192/192|37/29/37/29|慣性型；旋率20|
|斥候 #88 H|空|320 / 128|128/128|18/16/17/15|慣性型；旋率60|
|自殺蟲 #47 N|空|160 / 96|—/3|12/12/11/11|慣性型；旋率40|
|守護者飛螳 #44 N|空|352 / 256|256/—|22/22/21/21|慣性型；旋率20|
|女武神飛彈艇 #58 N|空|256 / 192|—/192|24/16/24/20|慣性型；旋率30|
|掠奪者 #81 H|地|320 / 256|256/—|16/16/15/15|iscript步態；旋率20|
|狂戰士 #77 H|地|224 / 96|15/—|11/5/11/13|iscript步態；旋率40|
|火蝙蝠 #10 H|地|224 / 96|32/—|11/13/11/14|iscript步態；旋率40|
|雷獸 #48 H|地|224 / 96|25/—|19/16/18/15|iscript步態；旋率40|
|海盜攻擊機 #60 N|空|288 / 288|—/160|18/16/17/15|慣性型；旋率30|
|巨人 #17 H|地|256 / 256|160/256|16/16/15/15|iscript步態；旋率17|
|異形蟲 #54 H|地|160 / 96|15/—|8/4/7/11|iscript步態；旋率27|

旋率 1/256 圈/幀，不是度數；速度、加速度、煞停距離原始數值 Q8 及 web motion profile 都在 CSV。iscript 步行的 topRaw/effTopRaw 不等於每幀最大步幅，[原生15415–15439](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L15415-L15439) 本身警示該欄計算可能異常。不可拿它當實際移動速度。

### UNIx / 升級 / 引擎內建必須區分
[UNIx 21409–21439](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L21409-L21439) 可覆寫 HP、盾量、甲、建造幀、礦瓦成本、字串、weapon base/bonus damage（含砲座武器）；不可覆寫視距、索敵、射程、target flags、傷害型、彈數、半角、轉向、尺寸或動畫。18列 stock vs SPEED U 實際差異也只有 HP／盾／甲／礦瓦成本／建造時間和衍生有效甲。TRIG購兵售價、數量不是 DAT建造成本。PUPx 可間接改屬性；英雄另外有按ID指定的原生規則，不能只看英雄旗。
- #78 Fenix 自帶武器+64與 acquire+2格；#17/#18 Alan Schezar 對空+96及 acquire+3格。[1702–1726](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L1702-L1726) [12232–12245](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L12232-L12245) [初始化19913–19926](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L19913-L19926)。
- #53/#77/#88 固有加速；#54 固有速攻；#48 +2甲有科技條件。 [15370–15413](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L15370-L15413)。勿把普通刺蛇射程/普通斥候視距、普通異形蟲速度科技套英雄ID。

## 3. 索敵決策的直接／間接因素與 F77 差異

F77實際檔案：[combat-reach](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/combat-reach.mjs)、[combat](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/combat.mjs)、[combat-phases](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/combat-phases.mjs)。

| 層級（D直接、I間接、N未見直接） | 真正參與的原生函式與物件屬性 | F77/驗證重點 |
|---|---|---|
| D1 進候選 | owner/alliance、sprite visibility owner bit、hidden、invincible、cloaked/requires_detector 未偵測、observer disabled；靶 runtime flying ＋相應武器指標；Reaver 僅地面且同 region [1451–1475](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L1451-L1475) [1538–1553](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L1538-L1553) [8542–8545](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L8542-L8545) | F77 mobile 用 alive/team/domain；非全量原生 status 或視野。圖本來是否允許狀態另查，不等於全實戰必有差異。|
| D2 視野 | sight_range、blindness（2格）、空地視野、shared vision、parasite、detector之completed/disabled/blindness/hallucination [12219–12229](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L12219-L12229) [12369–12385](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L12369-L12385) [12672–12713](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L12672-L12713) | sight 不是 acquisition 的另一個 min()，同盟可共享視線；F77 HUD 購兵迷霧不是原生戰術迷霧。|
| D3 機何 | finder內框、方框±(acq+64)、實際兩框距採右下+1外框，整数公式；min-range、不能轉向時角度 [711–737](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L711-L737) [1868–1891](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L1868-L1891) [15486–15686](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L15486-L15686) | 原生整數距離公式維持。DAT武器框≠碰撞占位≠3D模型。|
| D4 threat rank | [1834–1861](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L1834-L1861)：worker2；能反擊0；不能反擊但可攻擊其他對象2；無攻擊能力可移動3、不可移動4；卵/幼蟲5；未完成或bunker載入代表+1；r0且cannot_attack+1。反向調用 unit_can_attack_target(target,observer)，所以 observer 的 invincible/hidden、detection 或域能改對方排名。 | F77 threatTiers 只看種類和 observer 域。Reaver 的 inside_count 在 unit_can_attack 與能否選中地面靶是兩件事；disabled/不可還擊的動態差異自此發生。|
| D5 首16/平手/走訪 | 每6級先收16個合法者，之後最小中心整數距離；同分保留先找到的（非ID）。Equal x邊界插入/移入會改走訪順序；砲座不加入 finder；random acquire 在最佳級多候選時才抽共享 RNG [1893–1932](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L1893-L1932) [get_best_score](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/util.h#L341-L355) | F77 全掃及穩定ID平手；所有候選合法過濾才計首16，不可在原範圍之外先塞滿。|
| D6 舊靶/命令 | ready_to_attack、auto_target_unit、order_target.unit 三層；舊頂級靶在射程+煞停餘量保留，外部暫降級1，後來合法候選需嚴格更佳 [2743–2782](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L2743-L2782) | F77 fight.target/foe 簡化；不把真的 source 命令與固定舊靶政策混一條。 |
| D7 **新：受擊喚起** | [13515–13619](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L13515-L13619) on_hit_should_change_target、on_hit_change_target、on_hit_aoe_change_target、on_unit_damage：受擊來源可成 auto_target，舊auto_target是否合法、雙方是否在含煞停射程；**同owner**鄰物件在 finder ±96px 方框可被警示（非96圓、非整隊盟友），其中 worker/burrow/是否可攻擊另判；首受擊者不能還擊時可走逃離分支。 | F77 無通用受擊鄰席auto_target機制。可能解釋近／遠集團哪時換靶；尚未由本份靜態資料知道實戰頻率。 |
| D8 **新：#54冷卻歸零特殊時鐘** | [1209–1223](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L1209-L1223) #54 Devouring One與#37普通異形蟲在每幀地武器倒數為零時強制 order_process_timer=0。一般 [12880–12896](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L12880-L12896) 10後每150F visible順序分配0…7、[7758–7796](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L7758-L7796) 主指令名義9F；AttackMove main15，通常18F；命令啟動與nobrk介入。 | 普通web每 planning pass選敵；Scourge已有9/18候選。不可將新通用候選時鐘直接套 #54。此條已交 Sol 做實函式元件。 |
| D9 生命週期 | 舊靶死、隐藏、丟失偵測、歸屬變更、index generation及同一幀新物件、visible list順序；死亡非單一HP條件 [8473–8481](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L8473-L8481) [12716–12753](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L12716-L12753) [2882–2916](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L2882-L2916) | 不把關聯武器全部刪除，已確認待發/已發分開；公平出兵完整送足保留。 |
| I1 速度方向/煞停 | [1729–1758](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L1729-L1758) moving flag2、目標同向≤32/256圈時餘量0；[13416–13426](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L13416-L13426) 僅flingy mode0 慣性有halt；下一速度而非幀平均，改變保留與追擊包絡，不改真正火力射程。| 飛機（含慢巡洋）、地面Archon 與普通 walking分開。|
| I2 攻擊半角/動畫/轉向 | [2830–2880](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L2830-L2880) movement flag8、pathing flag2、半角與next waypoint、真正能開火、兩域冷卻共享， [14680–14701](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L14680-L14701) opcode時讀實際靶。cannot_turn時則在 D3已有角度門檻；所有18原始皆可轉向，不表示 runtime 狀態始終如此。 | 起手≠釋出≠命中；Goliath砲座、Valkyrie burst、Zealot多次打擊、Firebat多段特例另查；不要把命中時間當索敵時鐘。 |
| I3 weapon target flags、彈體 | [13757–13772](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L13757-L13772) weapon_can_target_unit 檢查 air/ground、mechanical/organic、building/robotic、owner 等 flag，用於武器合法性、旁傷、特殊技能等層；一般 acquisition 不是直接使用該整套位元，而多由 weapon pointer 決定。彈速、TTL、muzzle、傷害/濺射改死亡與受擊喚起，非首靶排名。 | **target_flags 逐武器原始欄未保存**，不能從合法G/A推全位元。人工 ones/zeros 只作元件非真DAT。 |
| I4 動態status/科技 | disabled含lockdown/stasis/maelstrom；cannot_attack（[12828–12876](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L12828-L12876)）可能降rank0到1及阻止釋出；blindness改視距，stim/ensnare/acid spore 可影響速度與冷卻，一批狀態也改偵測 [12680–12685](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L12680-L12685)。 | 現有兵種有能量旗不代表當前允許所有技能；測真能否出現與人機控制，不自行新增。 |
| I5 HP盾甲/傷害體型/傷害值 | 一般排名函式沒用剩餘HP大小、裝甲等；死亡與受擊間接作用。另有 unit_strength 讀HP/盾、武器傷害、冷卻、射程等 [849–866](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L849-L866) [20828–20906](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L20828-L20906)，不能冒充一般索敵評分。 | F77 bot-defense 購兵策略也非單兵索敵。固定位置、存活與合法性，改HP/甲/N/E/C不應改第一次排名；自然對局死亡後可分歧。 |
| I6 AI/order DAT | computer/human_ai_idle、return_to_idle、attack_unit、attack_move、order can_be_interrupted、valid_for_turret、targets_enemies、animation、right_click_action；[17205–17206](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L17205-L17206) [16893–16931](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L16893-L16931)。ai_internal 有讀欄，未在此一般 acquire 路徑找到直接使用。 | 不能用名稱猜每兵原始 order 欄或宣稱已知SCX全部觸發；指定 order fixture 要明示人工控制。 |
| I7 共享RNG | [13197–13204](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L13197-L13204) 單一LCG，多tag19候選、12冷卻抖動、29Guard初始延遲、14/15生成、3/4/5/6/7腳本等，非每tag獨立。HoldPosition / TowerGuard / 特殊fallback 用 random；普通AttackMove按最小中心距。 | F77 每單位独立 attackRng；區間相同不代表序列相同。新實驗需固定相同 state/draw，單因子，先不改全局RNG。 |
| N1 非直接 | 3D模型大小/面數、渲染相機、顯示高度、顏色、音量、購買UI文字、portrait、售價不進此索敵函式。placement size是建造/放置用概念，非武器框。 | 售價改組成、美術影響FPS為間接。 |

在一般完整可見/已完成/活著、非無敵、同區域、未被控制且彈藥固定的基線假設，18×18 的不同物件配對含246合法空地組合（199個同級可反擊 rank0，47個不能反擊但可攻擊其它域 rank2）、78個不合法；僅是靜態推導，特別 #81 彈庫乾涸且被空軍觀察，可使 rank2→3，地面同區域的互相可選性判斷不必依內彈數。未完成/Disabled等一加入就不是這份種別矩陣。

## 4. 按兵種的獨特待測條件
- **陸戰隊 #20（Jim Raynor (Marine)）**：一般近遠程雙域；方向半角16；同武器兩域；受擊auto-target/先16/射程+煞停。
- **重騎兵 #78（Fenix (Dragoon)）**：Fenix 自帶+2格；雙域同武器；半角128不等於已起手；早期舊靶短暫容忍另測。
- **飛螳 #55（Kukulza (Mutalisk)）**：英雄；飛行慣性；彈跳獨立候選/次靶不改母體索敵；候選可見性、敵我、排序、共享RNG。
- **刺蛇 #53（Hunter Killer）**：英雄速度固有；雙域同武器；行走iscript；目標框與轉向；接令及直接交付。
- **破壞能 #76（Tassadar/Zeratul (Archon)）**：英雄地面非空軍；飛行式運動的地面物件；短程雙域與8格視野；旁傷非新索敵。
- **死靈式戰機 #21（Tom Kazansky）**：英雄空軍；兩域不同武器但共用冷卻起手；兩域可行性與換靶需分離；不預設隱形。
- **末日巨獸戰巡艦 #28（Hyperion）**：英雄空軍；兩域武器；速度慢且慣性；#24普通N已校正；大框不是威脅權重。
- **斥候 #88（Artanis）**：Artanis固有速度/加速度/旋率；實射程與雙域候選；雙發同幀/共享冷卻；勿套普通Scout視距升級。
- **自殺蟲 #47（Scourge）**：普通空軍僅反空；接觸3px與索敵96px分開；獨特follow-ahead/全域時鐘/諸研究另線。
- **守護者飛螳 #44（Guardian）**：普通空軍僅對地；慢速大框；256px索敵/武器；空中不反空導致優先級隨observer域。
- **女武神飛彈艇 #58（Valkyrie）**：普通空軍僅反空；合法首靶與四波多枚/80枚上限/已發與待發分開。
- **掠奪者 #81（Warbringer）**：英雄地面僅對地；同區域與<512路徑限制；內彈計數/出膛與回補；#82非母體武器欄。
- **狂戰士 #77（Fenix (Zealot)）**：英雄固有加速；15px近身；2次近戰opcode可分靶；非兩個獨立射手。
- **火蝙蝠 #10（Gui Montag）**：英雄；32px地面；3次火焰事件和旁傷；持續起手不能只用DAT彈數。
- **雷獸 #48（Torrasque）**：英雄；地面25px；甲+2由PUP/原生函式；不把裝甲變優先權；腳本stride。
- **海盜攻擊機 #60（Corsair）**：普通空軍僅反空；9格索敵大於5格武器；1盾非索敵權重；命中偏位/空濺獨立。
- **巨人 #17（Alan Schezar）**：英雄車體17／砲座18；8格索敵共用；地160/空256；砲座observer、角度、位移、槍位另線。
- **異形蟲 #54（Devouring One）**：英雄地面；15px攻擊而96px索敵；cooldown upgrade 固有、8→5且jitter；走步非普通版加速。

## 5. 新實驗矩陣（已交 Sol，這份不是其實際測試結果）
- **P0 A2：受擊喚起與同席96方框**。18受擊種類，以舊auto靶A／新傷害來源B，沒有/有實際傷害事件，保留其它位置/生命；兩靶 R±1 與 R+halt±1，B不同空地、同級或高級、合法/不可還擊；同owner近兵、同盟另一owner同位置；96方框 ±1、角落、大框中心超96但框交界。實際原生函式 on_hit / on_unit_damage / unit_finder，逐層記 own/neighbor auto_target 和之後 command／實際出手。若完整 source sight依資料不可做，使用被控制的元件狀態並標註。
- **P0 A5：#54特例**。#54/#37正控制（#37非實購），#77/#48/#20陰性；cooldown=0/1/2/5、order_process_timer=0…8，actual update_unit_values；A/B 增刪在冷卻歸零前/同/後1幀，A保留/離射程，B同級/更高級。單獨保留 RNG tag12、source 0..8時鐘和事件，用新的四席近戰自然回合查實際換靶/命中。
- **P1 A1/A3：所有18×18、雙向反擊資格與 rank**。324基線，246合法組各注入單獨 observer disabled/invincible、target disabled/invincible/hidden/non-visible/uncompleted/cannot_attack、cloaked+detection、runtime flying flip(合成)，不改其它條件；Reaver 同區域/隔離、inside 0/1 和區域跨線。以固定生命和座標只改HP/甲/傷害型/傷害體型為負控制；target_flags 另獨立合成真函式，不冒充DAT值。
- **P1 視野**：新靶在 acquire R−1/R/R+1；source visible/detected bit四組、同席/共享/不共享、blindness、空地高低差；先確定實際地圖視野條件，不直接將web改成新的霧。
- **P1 首16／順序**：16/17/32同級、近的最後走訪、前候選非法/不同tier、平手中心X端點相同、從左右移入、死亡/新生成/轉控。不使用ID替代實際finder排序，source非隨機AttackMove與HoldPosition/TowerGuard分開。
- **P2 A4 運動／射程**：速度零/滿速/減速，兩者相向或同向轉差31/32/33單位（45度附近）；R±1與R+halt±1、舊靶同級/更高級側靶。慣性空軍／地上Archon／walking三種；min range人工設 >0只能作算法反例。旋率和武器半角聯合量測實際第一發，不只 foe。
- **P2 生命週期及共享RNG**：插入/移除/reveal/hide、reset±1、同index generation、owner transfer、nobrk拒絕、同一tick釋出/死亡；成對只插入單筆原生RNG draw，量影響後續target/shot，不立即改全局。購兵整批待發送足不准破壞。
- **P3 原始缺欄**：查合法來源有無 order DAT／武器 target_flags／elevation／iscript；未恢復只以人工旗標作E1專項。真圖能力未知不能加新技能。

已做過的已接受起手、巨人車體/砲座及塔、Warbringer與Scarab/Scourge三條密集線皆保留原報告，只用所需作控制。舊 BattleCraft-v668-targeting-20261224.zip、BattleCraft-v674-F75-targeting-order-research.zip、BattleCraft-v675-accepted-attack-order-phase-research.zip 已有側靶、舊靶、phase多組原生紀錄；避免把同樣靜態測例無限複製。12/26 BC-ASTRA-SOL-GOLIATH-TOWER-RESULTS-20261226.md 的新元件結果另行引用。這次 priority 是所有兵種一般 acquisition 尚未覆蓋的屬性關係。

### 放行標準
每個測例有 case_id、引擎commit、實購 ID、seed、owner/team、visible/detected/status flags、HP/sh、原圖座標/內外框、acquire/range/角度/速度/煞停、候選順序與各tier入列、old/auto target、timer/ready/order/queue、武器 opcode 實際發射 target/frame、HP/盾傷害、RNG tag/index；記錄觀察前後，使用非補寫的 source 函式與真配置，不能用自己寫的公式測自己。若缺 MPQ/SCX：原生元件、舊同系SPEED歷史、F77三欄。新留出用193/1009/7919/31339四席實際回合、近遠兩群、塔與無塔、不同相位/速度/密度，保留負控制。單項候選先驗因果、需新證據且不混其他機制，43歷史重播及新格式回放。不可將原生相容層、2009真client與推導混稱；不因信心高就立即整體改版。

## 6. 明確未知
以下在舊export缺少：未初始化 acquire DAT、weapon target_flags 原始位元、computer/human_ai_idle／return_to_idle／attack_unit／attack_move原始每兵數字、ai_internal、right_click_action、unit_direction、elevation_level、group_flags、construction_animation、subunit2、image/iscript完整opcodes、order.dat每項、runtime狀態／當時完整視野與共享RNG。CSV/JSON已標未取回或null，不偽造。原生 source schema [data_types.h 80–172](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/data_types.h#L80-L172) 和 [weapon結構174–250](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/data_types.h#L174-L250)，[order 335–360](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/data_types.h#L335-L360) 明確存在，知道欄位不是知道真值。已掃多個舊ZIP文字與表頭，沒找到完整武器 target_flags 或 order 表；不另外取得未授權遊戲原始資料。

## 7. 重跑
需要合法存留的衍生研究ZIP及兩份固定原始碼，無需MPQ/SCX。以 Python3 / Node24：
    python3 audit.py --archive /path/BattleCraft-v668-18units-combat-coefficients.zip --openbw /path/OpenBW-4b046d5 --web /path/battle_craft-a409d44 --out results
    python3 case_plan.py --units results/unit-attributes.csv --out planned-cases.csv
audit-summary.json 有原始 header 和 F77 模組 SHA256；網頁 checkout須固定提交。不得把這個重跑稱作新原始DAT或2009對局測量。
