# Astra/Sol 雙線研究規劃｜2026-12-26 08:17（台灣時間）
Dot#2。依使用者指定：GPT-6.2 Astra Ultra 分線規劃，GPT-6.2 Sol Ultra 實跑。基準 F77/v6-76 a409d44f623527cd03daec7b0489be03a986a64f，OpenBW 4b046d5。2026-12-26 里程碑C01–03、T01–03 優先。完整來源SCX/MPQ仍缺，舊同系SPEED原生紀錄、新OpenBW元件、網頁F77新實跑分層，不宣稱2009新暴雪客戶端執行。正式版不變。

## A 巨人車體/砲座、一般兵種起手/換靶
1. 先重讀 BattleCraft-F75-special-targets-raw.zip（basic/flagIntervention/turret/dynamic/fair/ums）及 BattleCraft-F75-Goliath-Warbringer-Targeting.zip。舊4920組96同幀靶不同、1152改觀察者400換靶；某候選提升下次靶卻只10/6同靶同真正發射幀。#17車體StayInRange、#18砲座TurretAttack，獨立靶/方向/ready但共用實際發射閘門，不是雙倍火力。先辨別威脅觀察者/方向/域/合法候選/前16及既鎖保護；R±1、acquisition±1、雙域、近遠/同級強弱/不可見無敵、16/17/32候選、改索引順序；不換靶負控制。F77逐項 G-P觀察者→G-O獨立狀態→G-F准射，4席2seed、0/90/180度、靜止/移動/煞停/敵靶離開/死亡/換席，實際發射幀、彈數、扣血與車體位置分開。不動傷害、轉速、共享RNG。
2. 一般兵已接受windup與當前靶、命令重查分開。舊 BattleCraft-v675-accepted-attack-order-phase-research.zip：3888/2816挑戰配對，2112合法可比首發吻合，但636相位變更，狂戰士36例第一刀A第二刀B。新研究源 intrusive_list bw_insert_list：首項固定，新項插第二；body入visible/hidden、turret不直接入visible，reveal/hide改列表。源初10後每150F重分只遍歷visible，與9F handler、接受命令timer reset、iscript_nobrk分層；測新建、隱藏、死亡、重現、傳送、換席、首項離開及同幀新增，純hidden變動負控。Oracle只診斷。
3. 陸戰隊、重騎兵、刺蛇、狂戰士、破壞能、雷獸、異形蟲，再單獨火蝙蝠三波、斥候雙發。新seed193/1009/7919/31339，四席合法買兵，stock預先盲選至少8近遠/接受起手窗與4壓家或>16混域。前一來源幀存snapshot，分枝動作鎖/當前靶分離、來源列表/重查scheduler、合併；介入接受−1/F/+1、兩opcode間、回設±1F。真出膛與待發opcode不同，保持各已發彈規則。記逐幀ID、target、ready、角度框距、timer/cooldown/visibility、列表槽、opcode/weapon/靶、扣血與死亡/換席、有序事件。未加loader F77對照，真實留出不可只靠oracle，43舊重播及新格式、無其他邏輯變動才可另案候選。來源缺失不宣布原作整體相符或發布。

## B 光砲、孢子/地下菌落警戒與出手節奏
1. F77 defense-tower.mjs181–249 每來源幀掃活敵兵，以框距/ID，合法舊靶保留，6/0/10起手、22/15/32冷卻。OpenBW order_TowerGuard main_timer=0設15，find_acquire_random_target；威脅級每級前16，首批同級>1共享LCG19抽選。TowerAttack 再判靶、時間、角度、距離、動畫鎖、LCG12，地空cooldown同步；初10及每150F依visible次序重分0–7。不要混警戒、重查timer、renderer動畫。先複核舊4955接受、48真進場、優先24/24 vs0/24、同級47/96。
2. 光砲#162地80/空81、孢子#144空52、地下#146地53，核DAT acquisition、武器224px、angle、can-turn、sight/idle order；未知欄不猜224等於警戒。框41×33/48×48、223/224/225及警戒±1、方向、雙靶框；負控制錯地空、同盟、不可見、死靶、無敵、禁用、敵建築與單位。
3. 4合法塔武器×4方向×3界距×8初order相位×4guard main timer(0/1/7/14)=1536元件配對；留出3/11、±1/149/150、出生/目標到場1/5/14/15/16F/消失，冷卻0/1/名義−1、兩塔同時與一般兵共享RNG。記LCG19只群候選、LCG12真正接受、0..3；合法容器查ID generation，缺iscript只記 accepted/guard/order 不假造出膛。
4. 4塔武器×4方向×8配置×6seed=768：同級遠近、較強／弱、原鎖遠同級新近或低級後高、失靶/死/隱/換席、16/17/20候選順序、敵建築/反擊者/雙域。cold random、持續reacquire、普通find、明示靶分開；候選逐級前16/排除/共享LCG/初選後續鎖。不能只改近低遠高的特例。
5. F77真四席固定光砲 vs 購買三款、首次/替換/摧毀、舊彈飛行、新靶在224內/外/剛進，4席×4合法武器×4首次敵情×3塔狀態；原生僅合成新物件已註冊（不冒充SCX）。T03接受→出膛→命中25/60/100%距離，孢子砲口±1–3F留出；F77已校正地下命中效果，勿回滾。需完整iscript才能新證實出膛、命中。原始資料恢復後才新跑合法同系購塔及地形拒絕。
6. 統一時間軸 sourceF、30tick→floor(tick×50/63)、guard/main/order/150相位、合法候選、目標ID+generation、接受F、LCG12/19、地空cooldown、動畫/朝向、真正出膛、投射物、首次HP/盾與未發射。留出、固定/加購、四席、43歷史重播/新格式；只證明單元件不足以發布。保留圖、原始CSV、重跑工具與SHA。
