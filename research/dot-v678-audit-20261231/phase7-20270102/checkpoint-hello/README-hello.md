# F79 HELLO協商與成本規劃器（本機權威恢復研究）
正式 pin 9e79e3a、Node20.18.0、同一實際已核38模組。沿用首輪checkpoint、精確delta/tail與TCP接收器，不改正式狀態、舊重播或玩法。
- HELLO先交代 schema/generation、match/target tick、source manifest/engine exact identity、codec能力與目前可信基底seal/tick。只有保留期限內的精確基底才能候選delta/tail；如果最低成本方案依賴基底，先用此次nonce與完整基底 bytes 做一次持有驗證。nonce不准重用。這不是登入、身份驗證或防作弊，接收端仍是已可信權威模擬器。基底未知／過期／不存在／證明錯誤則直接full（若未支援full則拒），引擎或來源不符連full也拒。已持有最新目標且證明成功則0 DATA。
- 3個固定場景各候選3次本機測量中位數。成本＝資料幀＋PLAN/ACK與必要challenge/proof線速開銷＋接收端嚴格驗證／追趕＋實測基底驗證成本；本輪候選預先快取，未把一次性建置混入傳輸。近2ms平手偏full，再delta/tail。共同HELLO開銷不影響排序。不是公網RTT預測。
| 案例 | 1Mbps選擇/估計ms | 3Mbps選擇/估計ms |
|---|---:|---:|
| seed7829 +1 | tail 41.3 | tail 33.1 |
| seed7829 +600 | delta 235.3（full 237.6） | full 84.5（delta 91.8） |
| 1500兵起點 +30 | delta 670.2 | delta 280.8 |
600步的tail只有320B，驗證追趕中位數2692ms，雖最小絕非最快。1Mbps的full/delta差僅2.3ms，屬近似平手，未宣稱固定策略。基底持有驗證本機中位數約8.9／8.0／37.1ms，已計入。
- 22個實際localhost TCP連線、16 DATA、14唯一提交、8零DATA（當前目標2、拒絕6）；socket寫讀逐組交叉相等。包含假已知／假current基底、未知／過期基底、舊nonce/proof重送、過期HELLO、錯engine/source、無可用codec，以及選定tail實際序號錯序＋重送。所有拒絕無新提交，先證明後才送base-dependent資料。
- 二速缺基底都直接送1個full，含下行控制114,735B，整段約973／352ms；相較上一輪刻意先送delta再full的186,595B反例，沒有浪費一整個delta。大型已知基底delta實際 down含控制72,559B，整段約692／306ms。尾端payload194B、全包26350B，短距恢復合理；1Mbps短案刻意再送2幀，其實測耗時不可直接和3Mbps正常案相比。
- 兩速選定短尾共2步8有序事件與合法裸引擎記錄一致；成功或已current後16個窗口各再續15步，共240步778有序事件，完整state、head、paid帳本均一致（重複控制不當作獨立自然樣本）。原生OpenBW缺失的受擊/動畫/隊列/共享RNG仍只是觀察收據，不補猜，未修復 #76 跨引擎。
重跑：`node hello-test.mjs CURRENT_PIN_ROOT FIXTURE_DIR FIRST_RECEIPT_JSON`；需同目錄checkpoint.mjs、delta-tail.mjs、loopback-transport.mjs、hello-planner.mjs。只限127.0.0.1臨時TCP、雙向應用層pacing的可信權威端恢復原型，無多人部署；不得把完整快照向未授權玩家廣播或拿來取消戰爭迷霧。nonce只在合成研究中，收據不含實際私人對局。
