# 權威快照的 audience/capability 邊界（本機單元研究）
正式 v6-79／F79 9e79e3a，不改遊戲或戰爭迷霧規則。這是隔離的 fail-closed gate，並非身份驗證或正式多人服務。
- 已授權 execution 層的私下 registry 提供不可序列化的 opaque 物件 handle，內部 WeakMap 綁 audience、席位、對局、generation、source/engine identity SHA、capability、可信 target 及經HELLO驗證之基底證據。request 不能自報角色/席位/身份。更換或撤銷 registry 使舊 handle 立即無效。
- 全局 full、delta、command-tail 一律只許可信 authority 且具有各別 capability；delta/tail另需同generation/identity的可信基底。一般玩家即使誤配置全部capabilities仍先拒，未解析請求或讀取恢復資料。拒絕回覆只有 not-authorized。issuer只能放在已有身份驗證的 execution adapter，不能從網路暴露。此原型不防止取得真正 authority handle 的內部實體或取代產品身份鑑別。
- 89個路由負例（65恢復、24既有shop）全部統一拒、provider 0 次；另4個可信登錄不合法例拒。含四席、spectator/unknown、偽造/複製handle與role/seat/identity、錯對局/target/base/gen、getter未被觸發、撤銷及舊generation等。6個合法權威呼叫只讀合成marker；未傳真快照。四席 player 僅可由已綁定席位呼叫既有shop投影，無 recovery 讀取。
- 原正式 `visibility.mjs` 與 `shop-fog.mjs` 逐字核對 Git pin。合法 seed901 一人三Bot、1800步官方重播通過，5297事件中53 wait、89 enter/leave、53 buy、6 deploy。四席各以原 `visibleShopEvents` 對照，106次敵方wait及178次敵方enter/leave觀察被隱藏、106次敵方buy維持原白名單，14次來自原pending>0的buy仍不曝光 pending/arrived/arrivedUnits/staged、gold/cost、位置或新增未知私欄（四席重複觀察，不是獨立事件數）。6個deploy事件不屬該投影。
- **原白名單含 units 及 count，已付費ID可能含未部署者**。沒有透露哪個仍在等待的狀態，不等於所有未部署ID都不可見。這是既有行為，未擅改；若需更嚴格隱藏付費ID另須討論玩法。未推定戰場位置迷霧、log、旁觀者、語音或其他投影。
重跑：`node audience-gate-test.mjs CURRENT_PIN_ROOT FIRST_RECEIPT_JSON`（同目錄checkpoint.mjs、audience-gate.mjs）。只保存合成marker與統計收據，不含真私人對局或全局snapshot。
