# F77 異形蟲（英雄 #54）：CD 歸零與索敵命令時計

2026-12-26 / Dot#2 / GPT-6.2 Astra Ultra 研究線，**研究完成，尚不建議合併**。

## 結論先行

原生「異形蟲的特殊時鐘」是已確認的事，不只是「冷卻 5 幀」表列值，更不是 5 幀必然開火。OpenBW 在 #37 與 #54 的地面武器 CD 歸零時，會將其 order process timer 清零；下一個命令處理機會仍受既有命令、舊靶、攻擊動作、可達性、實際距離、角度及其他時間限制影響。其作用在 **每個 CD 已經是 0 的幀**，不只 1→0 的單一邊緣。下列只是已釐清的規則與控制實驗，不是完整 2009 原圖新實跑。

### 三層證據，不能合稱一種原作實測

1. OpenBW pinned commit 4b046d5f65302b10cb0a745f0fecd37ec85b20a8，原 bwgame.h SHA256 5ee316ca2c008c9252f7fde7444ca5dc7f35440549be2576dc37fa228fb31ae6。以註冊在引擎容器內的 ID 和物件實際呼叫 update_unit_values、global order assignment 前綴、execute_main_order、AttackMove / AttackUnit。除三個反事實切換及診斷計數外使用原本函式。來源位置固定；目標位置按幀指定；不模擬完整原生移動、地圖觸發器、iscript、渲染或扣血。
2. 歷史同系 SPEED/OpenBW 的英雄資料與舊逐幀記錄（非這次重跑）：research/BC-V6-47-TRIO-CALIBRATION.md 及 research/trio-v647/aim-base-v645.csv；#54 對固定目標的舊校準為射程15 px、名義CD 8→5、准射到首命中一原生幀。歷史全18兵種稽核在研究封存 642d6bf，所用數值快照見 input/type-input.txt（#37 普通異形蟲有對照用人工數值，不等於原圖新增一般異形蟲）。
3. F77 實際 S.step（主分支 a409d44f623527cd03daec7b0489be03a986a64f，v6-76），執行獨立 hook 候選，沒有變更正式檔。先測合成對照，再以真實購兵、不瞬移單位、不設定人造 HP 的自然四席演進作留出。

**完整2009原附件 / 原Blizzard client / MPQ / iscript 未取得。** 原生接受次數表示武器 CD 指派與對應亂數事件，不視為造成實際傷害的次數。人工 busy=1/7 只提供動作鎖對照，不代表原生動畫的真實長度。

## 一、拆解原生處理順序

- 全場開局第10幀及之後每150幀，依可見單位鏈表順序為 order_process_timer 分派0..7。
- update_unit_values 的特殊 #37/#54 清零在其後：CD遞減後仍為0時，令 order_process_timer=0。多單位樣本中52筆全場分派為正值但被此規則清零。
- execute_main_order 的一般命令處理固定重設時計8（接下來一般為9幀一個處理機會）；並不是9幀才會首次看見目標，更不能把每個動作整體都改成9幀。
- AttackUnit 發起後一般有 order_process_timer=min(timer, coolDown−1) 的尾端縮短；#54/#37 另有自身清零，在本關聯實驗中壓過此一般尾端的影響。
- AttackMove 另有 main_order_timer=15 閘門；不能因 CD=0 就把「行走中搜索目標」頻率放開。
- 瞄準、真正射程、movement_flags &8、iscript_nobrk 等屬於不同階段。CD0仍可能沒有合法行動。沒有原生 iscript 時，不得宣稱完整起手、射出、命中時間復原。

來源固定連結：
- [每單位更新與特殊CD歸零](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L1209-L1223)
- [全場相位分派](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L12880-L12889) 與 [開局配額10](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L19945-L19946)
- [執行命令時計](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L7758-L7796)；[AttackMove main15 閘門](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L4807-L4827)
- [攻擊與舊靶重判](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L2739-L2782)
- [AttackUnit 與准射](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L2830-L2880)
- [準備攻擊旗標](https://github.com/OpenBW/openbw/blob/4b046d5f65302b10cb0a745f0fecd37ec85b20a8/bwgame.h#L502-L513)
- [F77版本](https://github.com/xdxd-lab/battle_craft/tree/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats)

## 二、新原生元件控制（3,072角色/方案，每個54幀×四種方案（共663,552筆角色幀））

單兵2,880案：兩種異形蟲各1,152案（舊靶、近遠、短時入射程、死亡、方向、初相位、兩種人工動畫、兩種共享LCG種子），四種負控制各144案（#20、#48、#53、#77）。另48四兵場景、192個角色：各角色使用同一場景的 LCG 推進及實際可見單位次序。

- #54原臂62,208筆，CD0共38,960筆，清零後timer不為0的筆數0。5,908次准射CD值，4/5/6/7幀分布2,397 / 912 / 1,641 / 958；全部吻合 5+((LCG>>16)&3)−1。每場共享種子，不是每個角色一條獨立隨機序列。
- #54 關閉 CD0 清零，1,152案中882案原靶序列異，837案准射/CD序列異，接受5,908→3,773；#37數字相同。四種普通時鐘負控制各0/144改變。
- 關閉一般 AttackUnit CD>0 尾端縮短，#54/#37各0/1,152改變目標或准射序列，270案中間timer不同；四種負控制各144/144准射序列改變。證明前者特殊分支不可等同一般尾端。
- 關閉 AttackMove main15，#54 432案目標序列、360案准射/CD序列改變，准射5,908→6,309；其他控制在此矩陣無差。短進出射程例（目標B第6幀入、第9幀離），六個初相位與種子配對：原臂0/6准射，取消此閘則6/6在第7幀准射。
- 四兵角色192個，禁特殊清零後121個目標序列、192個准射序列不同，准射1,744→1,114；禁一般尾端不改目標／准射，67個中間timer有差。
- 穩定老目標、六組初相位/Seed控制：原生63次准射，第一幀皆可准射；禁特殊清零36次，首個依先前初相位在1、5或9幀，其後9幀。種子17、phase4例原生 F1/8/12/16/22/27/31/37/44/51；禁清零 F5/14/23/32/41/50。
- 不能視 CD0=開火：CD0且實際執行 AttackUnit 函式、沒有准射27,004筆，其中4,677筆有人工 busy7+movement8/nobrk。這是阻擋門測試，不歸因為一律由動畫造成。

圖01與 report/native-matrix-summary.csv；原始每幀在 results/native-G-P.csv.gz。policy0=原臂、1=禁特殊清零、2=禁一般尾端、3=禁main15（單因子反事實）。group0單兵、group1四兵。

## 三、網頁逐幀候選（改公式不如保留分層）

實際F77 S.step共1,872 runs / 128,656 steps。264選定同幾何控制，224個#54八臂、40個其他兵種兩臂。合成老靶／新靶位置按原生元件幀指定；same initial per-actor random seed只為隔離亂數，不代表自然全場亂數流相同。少數人工鎖（busy7、人工不能攻擊）沒有等價F77動畫，故主表保留112乾淨案例（busy1且非人工禁止攻擊場景）。逐幀計數只在真正原圖幀前進時比對，不能把一個30Hz網頁步當成24Hz原生幀。

| F77候選 | 112案准射+CD全程同原生 | 目標全程同原生 | Web准射 | Web shot | Web實際HP傷害 |
|---|---:|---:|---:|---:|---:|
| stock | 42 | 16 | 846 | 846 | 42300 |
| 只准射reset / 僅有原圖幀前進才重查 / 再禁止無原圖幀取消 | 42 | 16 | 846 | 846 | 42300 |
| 9F但無CD0清零 | 20 | 26 | 432 | 432 | 21600 |
| 9F加CD0清零 | 60 | 32 | 846 | 846 | 42300 |
| 9F加CD0清零但無尾端 | 60 | 32 | 846 | 846 | 42300 |
| 9F加CD0清零＋AttackMove main15近似 | 68 | 69 | 792 | 773 | 38650 |

對照元件原生796次准射，沒有原生真實shot／HP可比。模型的「main15」是近似網頁的「無記憶靶且無攻擊動作」而非原生完整命令隊列。不能因68/69較多就上線：同樣測例的實際 Web 傷害改變，還有准射取消。其他四種控制40/40最後digest與stock一致（只作用#54）。

六個穩定老靶的乾淨控制：原生63次，F77既有stock准射時點和CD完全吻合63/63；實際F77 63 shot、3150 HP。有CD0時不用硬改計時而破壞它。noreset臂36/63。

圖02、web-clean-per-case.csv、web-clean-summary.csv。全部資料在 results/web-controls.json.gz 與 web-cases.json。

## 四、實際合法購兵留出（四種種子輪換四席，16對局/19,200步）

種子71、97、193、1009。兩席異形蟲、另陸戰隊與狂戰士；正常開局零礦、S.shop與S.step，購兵到tick330，跑到tick1200。這是四場短自然交戰而非指定數值重播。檢查買/生/部署、shot、impact、tower-impact、defeat、finish事件列表、全席終態對帳、結束digest與真扣血。不是完整逐步所有內部狀態相等證明。

- stock與frameOnly、frameOnly-noCancel：四場事件列表、終態digest及各席付款/部署/損失/擊殺/餘額完全相同（4/4）。被觀察的#54非原生幀 foe變更，stock合計1,288→frameOnly365；後者仍包括目標合法性維護，不是完整時間凍結。frameOnly-noCancel把無原生前進幀的已起手取消事件10→0；維持了同樣實際shot及HP。
- 9F+reset+main15候選：4/4事件及最終digest不同；購兵次數不變但終態各席有差。#54對移動單位實扣HP 49,000→50,000；36,750→32,500；49,500→52,700；45,500→36,200。非必然提高或減低輸出，也尚無真實原生全場真值。
- 因此 frameOnly 是有機會局部隔離的研究候選，仍需逐步完整狀態、其他合法事件與原生證據對照，不能因四個末態吻合視為已還原。CD特殊清零及main15需重建命令層而非掛在每步選敵；不可把「找靶」與「准射」、「發出攻擊」與「造成傷害」合成一個條件。

圖03、web-natural-summary.csv、完整紀錄 results/web-natural.json.gz。

## 四席自然研究另線補驗（Dot#2）

主研究者已獨立跑5場×1200步，補嚴格逐步對照：frameOnly 完整狀態5719/6000、僅忽略#54 foe後6000/6000；frameOnly-noCancel完整5718/6000、僅忽略foe5989/6000，再忽略fight.target/lastTarget後6000/6000。兩者事件6000/6000，全部有原生幀前進的4,760步均完整狀態相同，五場末格也相同。證明雖皆未改變此次實際戰果，但兩者不具嚴格逐Web步等價；frameOnly改變少，先保留，不發版。另件：BattleCraft-F77-Ling-FrameOnly-Strict-Parity-20261226.zip。

## 復驗及交接

請先確認原版/近似平台層級，再使用 reproduce.sh 指定 OpenBW checkout 與 BattleCraft F77 checkout。g++、Node v24.24.0、Python pandas/matplotlib。source component explicitly synthetic; no game data assets. 所有測試工具、衍生數字、實際測得CSV/JSON、圖及來源位置包含於本 ZIP；不含原始遊戲資料、第三方錄影或本地電腦文件。沒有正式分支更新，也沒有推送本包。

下一步優先用 parent 獨立自然觀察驗證不同時計間的暫態目標及攻擊動作狀態，分別比對每個 Web tick 及真正原圖幀前進的截點。若取得合法完整原圖/原生動畫證據，配對穩定老靶、短接觸敵群及死靶換靶之首發／傷害；不放寬測試以求候選通過。
