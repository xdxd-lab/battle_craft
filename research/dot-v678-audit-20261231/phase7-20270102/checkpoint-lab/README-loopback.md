# F79 本機 TCP 限速重連實驗（隔離研究）
Node 20.18.0／正式 pin 9e79e3a，沿用 checkpoint 與 exact delta/command tail；只開 127.0.0.1 臨時 TCP，由 1／3 Mbit/s 兩種雙向應用層 pacing 限速。沒有外部服務、登入、簽章、真四人連線或手機實機。
- 12個實際 TCP 連線、30次送幀（兩速各6連線15幀），伺服端與接收端 socket 寫／讀 bytes 全交叉一致；各速521,030B下行、3,226B上行，含刻意錯誤及重送控制，不是正常每局流量。計入自訂幀頭、HELLO、ACK，不含 TCP/IP 開銷。
- 每速一次切斷幀中途（只送505B、未達整個665B幀長），接收端未提交；重連後 stale generation、錯序、未知目標、壞內容 SHA、衝突重送均拒。成功後同序重送與新 generation offer 均不再提交。大型 delta 成功提交後刻意關閉接收端 TCP、未送 ACK，送方實際讀不到 ACK；再連的同一目標不重放，舊 valid 目標 rollback 拒。缺基底先拒 delta、同序改 full 只提交一次。各速3次真正提交，其他分支狀態／付費資料不變。
- seed7829 合法一人＋3Bot，1200→1800步尾端復原兩速共1200步6110有序事件逐步一致，尾中及基底待執行指令都保留，官方重播通過。每速 tail、delta、full 三個接收狀態各再跑30步，兩速共180步648事件一致；繼續到1830步，未來指令已消化、697付費 ID 均部署，0沒收。大型封存基底後追蹤11個舊 pending ID，1個部署、10個仍待機、0漏帳。
## 一次實測（毫秒）
| 正確幀 | 實際下行 bytes | 1M送出/驗證 | 3M送出/驗證 |
|---|---:|---:|---:|
| 指令尾 | 665 | 6.1 / 2829.9 | 2.1 / 2757.0 |
| 1500兵起點 delta（+30步） | 72044 | 577.3 / 58.5 | 192.8 / 57.7 |
| 1492兵當前完整包 | 114551 | 917.5 / 36.0 | 306.7 / 34.8 |
尾端非常省傳輸，但同引擎重新模擬600步是主耗時。缺基底實驗特意先送錯 delta 再 full，整段約1540／540ms；正式協議應先看 HELLO 基底而省掉第一包。提交與舊代拒絕尚只是可信本機權威端研究，不可用這些 full state 廣播或假裝已實現戰爭迷霧。
原生端 coverage：phase4 歷史索敵 sidecar 為已可續存研究模組；同席受擊記憶、native動畫旗標、隊列全部內容、共享RNG全局消費次序僅部分觀察或未捕獲，不能用目前 F79 欄位編造。首輪程式拒把 evidence.scope 設為 restore，也拒無匹配 history adapter；本輪只恢復正式F79，不宣稱 OpenBW／2009 原版重連。
重跑：`node loopback-test.mjs CURRENT_PIN_ROOT FIXTURE_DIR FIRST_RECEIPT_JSON`（需同資料夾 checkpoint.mjs、delta-tail.mjs、loopback-transport.mjs）。receipt 與源碼不含實際使用者遊玩檔、對手位置/帳戶憑證。耗時為這一次本機實驗，不能外推公網RTT或多人效能。
