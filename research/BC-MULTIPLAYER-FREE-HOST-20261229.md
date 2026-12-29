# BattleCraft 多人即時連線：免費主機與自架遷移規劃 v0.1

- 日期：2026-12-29（台灣時間）
- 狀態：**規劃保存，尚未獲准開始實作、開通主機或對外部署。**
- 基準：正式遊戲 v6-76／重播格式 F77，main `a409d44f623527cd03daec7b0489be03a986a64f`。
- 目標：零新增主機費用的小規模私人遊戲；首先四人 2v2，之後驗證八個同時連線端。真八席對戰是獨立玩法需求，不把觀戰者等同八位玩家。
- 本文件整合 12/28 GPT-6.2 Astra Ultra 調研、12/29 離線補驗、以及使用者最新頻寬決策。各項免費服務限額日後可能變更；真正申請前再核對。
- 無須為此更動目前 GitHub Pages、單機版、研究分支及正式遊戲規則。此分支僅供保存與接力。

## 1. 推薦系統架構

第一階段用一個 Node.js WebSocket 權威伺服器（Render Free 僅是驗證候選）；未來同一服務可移至本地電腦。前端繼續用 HTTPS 靜態頁，伺服器透過 WSS，避免 HTTPS 頁面連入未加密的 WS。**雲端或本地只要一個權威模擬來源**，不讓每位客戶端自行裁決金幣、碰撞、傷害或勝負。

```mermaid
flowchart LR
    A["手機 Chrome / 玩家 A"] <-->|WSS| S["單一房間權威伺服器 / Node.js"]
    B["手機 Firefox / 玩家 B"] <-->|WSS| S
    C["Mac 瀏覽器 1 / 玩家 C"] <-->|WSS| S
    D["Mac 瀏覽器 2 / 玩家 D"] <-->|WSS| S
    P["GitHub Pages / 獨立測試前端"] --> A & B & C & D
    S --> E["原始 sim.mjs / 30 Hz"]
    E --> V["視野投影 / 各端差量 / ACK"]
    V --> S
    E --> R["有效指令與重播記錄"]
```

- 客戶端上傳操作指令（含每席工作階段 ID、序號、所需參數）；伺服器固定 30 Hz 運算，發送已驗證的回覆與 5–10 Hz 狀態差量。加入、基線遺失或重連時發送適合該席的完整快照。
- 本機渲染仍可朝 60 FPS 目標，透過畫面插值與本地非決策性粒子效果呈現；30 Hz 模擬不降頻、不改部隊數量或戰鬥規則。客戶端絕不能用插值資料當權威碰撞判定。
- 伺服器沿用 [sim.mjs](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/sim.mjs) 已有的 `createSim`、`step`，以獨立多人實驗入口串接，保留單機回歸。現有四席、單人加三電腦不是四真人連線。
- 單一權威避免依賴不同 JS 引擎的完全確定性；[Issue #76](https://github.com/xdxd-lab/battle_craft/issues/76) 的浮點末位差仍應保留研究。重播保存引擎版本、seed、有效指令與 tick、digest；同一指定伺服器執行環境先驗證舊 F77 相容。純 lockstep 暫不採用。
- 使用 WSS 可靠順序傳輸，監測 TCP 佇列與阻塞；未送出的過時視覺差量可合併或替換，但不能跳過相依的增量、已確認的指令或權威事件。若基線不一致，送新的快照並重建基線，不無限堆積。

## 2. 免費方案與替代路線

| 選項 | 早期定位 | 限制／決策 |
|---|---|---|
| Render Free | 首輪免費雲端權威伺服器 | 0.1 CPU、512 MB，750 小時/月共享額度，Hobby 出站 5 GB/月（調研時）；無流量 15 分鐘可休眠、下次約一分鐘喚醒，實例可重啟、檔案系統不持久。先測 CPU 再決定，不承諾 600 兵。 |
| 本地 Node.js（3 Mbps） | 未來主要自架選項 | 若具可達公網及所有者同意的 TLS、防火牆與認證，才能直連；同一 LAN 測試不受 WAN 上傳限速直接約束。 |
| 本地 Node.js＋Cloudflare Durable Objects | CGNAT／無公網 IP 或不願開入站埠時的備用 | 本地主機主動對外 WSS，免費中繼接收與轉發，不重算全戰局；需量測中繼延遲及每日配額。 |
| WebRTC P2P | 後續低延遲實驗 | 仍需 signaling、NAT 穿越及可能的 TURN；主機斷線、手機背景化和 host 公平性要處理，先不採用。 |
| Supabase Realtime / Firebase RTDB | 大廳、房號、在線狀態等低頻資料 | 高頻戰場廣播容易用完免費額度，不建議當戰鬥資料庫。 |

### 2.1 免費限制（調研時，不保證未來不變）

- Render [Free](https://render.com/docs/free)、[Pricing](https://render.com/pricing)、[WebSockets](https://render.com/docs/websocket)：免費實例受運算、頻寬與月時數限制。無付款方式時，依當時文件超額可暫停；不應綁卡或升級以避免意外費用。WebSocket 入站訊息可計入活動，並不代表免費服務永遠在線。
- Cloudflare [Durable Objects 定價](https://developers.cloudflare.com/durable-objects/platform/pricing/)、[WebSocket hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/)、[workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)：Free SQLite DO 當時每日 100,000 計費請求、13,000 GB·s，入站 WebSocket 訊息 20:1 折算，出站不按請求計；使用 hibernation API、不要逐 tick 寫資料庫；免費超額會拒絕而非保證服務。8 人每人每秒 2 則合併指令、主機每秒 10 則更新，假設 30 分鐘約 2,340 則計費請求（不含手續、額外分流及其他請求），不是實測帳單。
- [Supabase Realtime](https://supabase.com/docs/guides/realtime/pricing) 當時免費 200 萬訊息/月；一次廣播送出加 8 人接收＝9 則計費，10 Hz × 30 分鐘＝162,000 則，20 場即 324 萬，尚未含指令。[Firebase RTDB](https://firebase.google.com/docs/database/usage/billing) Spark 當時 100 同時連線、1 GB 儲存、10 GB/月下載。兩者不必用在第一期。
- [WebRTC 基礎設施](https://web.dev/articles/webrtc-infrastructure)；[Cloudflare Realtime/TURN](https://developers.cloudflare.com/realtime/sfu/platform/pricing/) 曾提供免費用量，但超出仍可能產生成本。在零新增主機費用的硬條件下不得自動升級、購買網域、付費 TURN 或付費 VPS。

## 3. 自架頻寬預算（採 3 Mbps 主基準，1 Mbps 低頻寬備案）

假設都是穩定**上傳** Mbps（非 MB/s 或下載），所有客戶端位於遠端，25% 模型通訊開銷、預留 30% 頻寬。故 3 Mbps 的建議上傳預算 2.1 Mbps；1 Mbps 則 0.7 Mbps。這是起始目標，不是保證，且不先犧牲玩法。

估算公式：Mbps = 客戶端數 × 每次資料 B × Hz × 8 × 1.25 / 1,000,000。

| 傳送方式 | 4 個遠端 | 8 個遠端 |
|---|---:|---:|
| 512 B × 10 Hz | 0.205 Mbps | 0.410 Mbps |
| 1 KiB × 10 Hz | 0.410 Mbps | 0.819 Mbps |
| 400 單位 × 12 B × 5 Hz 全量 | 0.960 Mbps | 1.920 Mbps |
| 600 單位 × 12 B × 10 Hz 全量 | 2.880 Mbps | 5.760 Mbps |

10 Hz、含預留及模型開銷時，每人每次最大遊戲負載：3 Mbps 約 5,250 B（4 人）／2,625 B（8 人）；1 Mbps 約 1,750 B／875 B。這尚未替 ACK、重連快照、額外狀態和重傳獨立留額度，不可當作全部可用給單位資料的容量。

### 3.1 12/29 離線資料補驗

- v6-76/F77 四 bot、seed 17、60 秒，最多 238 隻活單位。在模擬的 10 Hz uncompressed binary delta 格式中，單份更新 p95 1,550 B、峰值 1,850 B；一秒滾動流量 p95 14,857 B/s、最大 16,563 B/s。
- 四份遠端單位資料加 25% 開銷，p95 約 0.743 Mbps、峰值約 0.828；八份 p95 約 1.486 Mbps、峰值 1.656。若共用資料能透過兩份隊伍投影交給中繼，家中上傳約 0.371 Mbps p95、0.414 峰值，未含私有欄位；不能把這當成總流量或已證實壓縮成效。
- 估算 codec：12 B header、14 B spawn、5 B removal、5 B ID/mask、位置改變 +4 B（1/64 量化）、HP/shield 改變 +4 B。沒有網路連線、加密真實開銷、重傳、快照、塔、ACK、效果等；單一較長 seed 不能代表 600 兵對局。下階段應測量真實封包與每秒／每場／每月流量。
- 2 GB 高速流量若全部用於連續平均 0.74 Mbps，上傳約 6 小時（十進位 2 GB）；p95 **不是平均值**，且實際計費可能包含雙向流量。小規模偶爾使用通常可控制，仍要看真實帳單與平均用量；3 Mbps 主要設計不意味一定消耗 3 Mbps。
- 8 人、512 B × 10 Hz、25% 開銷、每月 20 場 × 30 分鐘，伺服器出站模型約 1.84 GB/月；4 人約 0.92 GB。連線 2 GB 的本地流量限制和 Render 5 GB 出站額度不是同一個計費桶。

## 4. 必須保留的正確性、安全與公平性

- [Issue #1](https://github.com/xdxd-lab/battle_craft/issues/1)：登入/進房使用房號、席位及不可猜測的 session token。控制四席須獨立；同 IP 或同手機的不同瀏覽器不可被錯判成同一名玩家。
- [Issue #2](https://github.com/xdxd-lab/battle_craft/issues/2)：每席以 session + command sequence 去重，伺服器先驗身分、序號與參數，再入隊。ACK 遺失時重送同 ID，伺服器重新回 ACK 而非執行；斷線保留去重狀態與席位。正常的第二次點擊以新序號允許取消。
- 離線複現：F77、seed 42、北席、Zergling beacon index 17、300 ticks，單次命令為 5 次購買、花 500 金幣、60 已付費單位；同 ID 重入同 tick 或下一 tick 會變為 0/0/0，因現有 [shop 切換](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/sim.mjs#L365-L387) 本身合法取消購兵。同 ID 去重的離線 gate 可維持 5/500/60；具新序號的第二次點擊仍取消。tick 75 重試只是離線重連類比，不是活連線測試。
- 依 [v6-74 無損部署規則](https://github.com/xdxd-lab/battle_craft/blob/main/research/lossless-deployment-v674/README.md)，已付款單位保留唯一 ID，阻塞時保留待部署、開路後重試不重扣款；不能因網路合併、斷線或重播造成吞兵。對比 paid/deployed/pending/forfeited/spent 與基準 digest。
- [Issue #3](https://github.com/xdxd-lab/battle_craft/issues/3)：現有 visibleShopEvents 過濾部分事件，不等於完整狀態安全。伺服器在傳送前做公開、隊伍、私有席位投影，差量及重連快照都要測。敵方不能取得購兵意圖、未公開金幣及不該看見的資訊；觀戰者只用公開視圖，不能當作弊側端。中繼依 verified room membership 分發，不將完整 state 廣播給各 browser。
- WSS/TLS、允許的 Origin、房間識別、短期 token、重連專用授權、訊息大小與速率限制、非法欄位與越席測試、最多房間／連線數，短期記錄不可包含不必要 IP 或憑證。日誌／完整事件讓測試可回溯；正式重播不改舊格式含義。使用環境變數管理秘密，不把憑證寫進 GitHub。
- Render Free 實例可冷啟或重啟：初期只支援暫時性單房， in-memory session 可應付網路短暫斷線，但不能承諾程序重啟後恢復對局；應提示房間失效，並有安全的重啟／重連處理。

## 5. 如果未來獲准開始：免費主機部署流程圖

```mermaid
flowchart TD
    A["現在：方案已保存 / 尚未開始"] --> B["等使用者明確批准"]
    B --> C["獨立多人實驗分支 / 不動正式版"]
    C --> D["本機 Node.js + WebSocket / 4 個獨立客戶端"]
    D --> E{"離線與本機的購兵、同步、迷霧、重連合格？"}
    E -- 不合格 --> D
    E -- 合格 --> F["使用者申請 Render Free / 不綁卡"]
    F --> G["連接指定 GitHub 實驗分支 / 建立 Free Web Service"]
    G --> H["設定建置、啟動、PORT、WSS、Origin 與日誌"]
    H --> I["建立獨立測試前端 / 取得測試網址"]
    I --> J["手機雙瀏覽器 + Mac 雙瀏覽器 / 四席驗證"]
    J --> K["3 Mbps、1 Mbps、600 兵、8 個連線端的測試"]
    K --> L{"免費主機 CPU、流量、延遲均合格？"}
    L -- 是 --> M["小規模私人試玩 / 持續在免費額度內"]
    L -- 否 --> N["等待可用本地電腦 / 3 Mbps 為基準"]
    N --> O{"可安全直連？"}
    O -- 是 --> P["本地 Node.js / TLS 及防火牆"]
    O -- 否 --> Q["本地 Node.js 向 Cloudflare 免費中繼發起 WSS"]
    P --> R["以相同驗收條件再次測試"]
    Q --> R
```

### 5.1 階段工作清單（全部未開始；程式命令僅列需求）

| 階段 | 主要執行事項 | 確認點 |
|---|---|---|
| A 準備（無帳號） | 鎖定 v6-76，新增隔離測試入口；套用原模擬函式，建立單房 server、房號、WSS 協議、席位登入／重連、觀戰模式和帶序號的輸入／差量；加入離線運輸測試 | 單機 F77 回歸、測試紀錄可重現，不改正式網址 |
| B 本機驗證（無帳號） | 在本機隔離環境起 Node.js 服務，4 browser 或自動測試客戶端；比較正常指令、同 ID 重送、真正取消、斷線、相反隊視圖。測 1/3 Mbps 上行與延遲 | 正確性、P95 與頻寬門檻未過不開始部署 |
| C 免費帳號（需批准） | 使用者自行註冊／登入 [Render](https://render.com/)（GitHub 或電子郵件）；確認選 Free、查看當時費率、不新增付款方式，不開付費資料庫。GitHub 授權最小化，僅選本專案 | 若免費方案要求付款或有額外權限，停下讓使用者決定 |
| D 部署（需批准） | Render Dashboard → New Web Service（非 Static Site）→ 指定 repo/實驗 branch → Node Runtime → Free。實作後才決定 root dir、鎖版 Node 與 package lock；典型建置 `npm ci`、啟動 `npm start`（腳本尚不存在，僅約定）。HTTP 監聽 `0.0.0.0` 及平台提供的 `PORT`，同服務提供 WSS 與 `/healthz`。設定允許 Origin、環境變數、權限與房間上限；關閉自動發布或先人工審核 | 取得 HTTPS 健康端點、WSS handshake、實例日誌與實際免費用量；前端測試用獨立 URL，禁止覆蓋正式頁 |
| E 四人實機 | 手機 Chrome 玩家 A、Firefox 玩家 B（可分割畫面）；Mac 兩個獨立瀏覽器/設定檔玩家 C、D；同一房號但四席 token。交替購兵、同步、迷霧、故意切換 app、重新加入 | 可驗證多 client/身分，不等於四台裝置或四條不同網路；另需異網真人測試 |
| F 容量測試 | 運行多 seed、300/400/600 單位高負載及長局；8 端先以 4 玩家＋4 公開觀戰者。記錄 CPU、記憶體、延遲、佇列、真實流量與免費額度；測低頻寬及重連 | 不宣稱八玩家已可用；免費預算超限即停 |
| G 未來自架 | 若 Render 不夠用或本地電腦就緒，沿用同一 server 版本。先 LAN，之後才選直連公網 TLS 或 Cloudflare 免費中繼；先確認上行與 CGNAT 狀態 | 需新批准才公開服務；不任意設定路由器、開埠或購買網域 |

## 6. 驗收矩陣（建議起始門檻，並非量測結果）

| 面向 | 驗收條件／記錄方式 |
|---|---|
| 正確性 | 無重複扣款、意外取消或付費出兵遺失；基準 replay 與同伺服器有效指令、金幣、單位、HP、勝負 digest 一致；舊 F77 仍可回放 |
| 迷霧 | 每席封包、完整快照、觀戰與重連都檢查敵方私有購兵及不可見資料不外泄 |
| 模擬 | 30 Hz 不降，1×速度的全步 p95 <33.3 ms，無持續落後／落後後有恢復；記錄 p50/p95/p99、單位數及 CPU，而不從單機 benchmark 推斷免費主機一定夠 |
| 端到端回饋 | 模擬 RTT 50/100/200 ms、加入 jitter、1–3% loss；合理網路情境下操作 ACK p95 目標 150–200 ms 以內（200 ms RTT／較差網路單獨記錄，不設不可能門檻）；測 TCP 重傳及佇列年齡 |
| 3/1 Mbps | 3 Mbps 主要試驗，目標 p95 1 秒出站 ≤2.1 Mbps；1 Mbps 低頻寬試驗預算 ≤0.7 Mbps。記錄峰值、重傳、快照及回填時間、平均每場 MB。必要時從 10 改 5 Hz 視覺同步或共用投影，不降低權威 sim |
| 重連 | 短斷線保留原席工作階段例如 30–60 秒（待定），重新驗證 token、重建視圖、重 ACK 同 ID、避免對局結果重置；測手機背景化及程序重啟的不同情境 |
| 裝置 | 實際 Android Chrome/Firefox 及 Mac；分別記錄單裝置雙 client 與不同實體裝置／網路的 FPS、幀時間與輸入狀態。背景頁受瀏覽器節流，不能推論伺服器故障 |
| 零費用 | 實際查 Render CPU/記憶體、出站／實例時數或 Cloudflare billed requests/GB·s；預測每月 20 場×30 分鐘是否仍有餘量。無付款授權即不得開付費服務；免費主機不足就暫停、改用本地方案 |

## 7. 實作前後的邊界

本文件僅是行動路線與技術交接，沒有實際創建 Render／Cloudflare 帳號、部署服務、連接外部 GitHub App、發佈網頁或修改遊戲程式。目前只有前期 GitHub 閱讀、若干純模擬離線資料和費用調查。下一步等待使用者主動同意開始，不安排自動部署或定期檢查。
