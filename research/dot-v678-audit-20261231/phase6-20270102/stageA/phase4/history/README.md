# F79 獨立歷史與付費檢查

基準 current = 9e79e3a779573577c837c25bc279733fe95959f6；候選 phase4/witness；Node v20.18.0。僅研究，未發布。

1. sealed-ground.mjs 從 prior archive new_ground/sealed-ground.mjs 改來源路徑，兩組歷史 golden current 57/57、witness 57/57。43組比 final、事件摘要、state/log/marks SHA-256、步號及買兵數，14組僅比 final digest。過關不代表證明所有歷史案例或原版行為。
2. ground-api.mjs：72 組 current/witness/cols 直接佔位 API 回傳 deepStrictEqual。8 手工分支覆蓋 rollback、單/多障礙 identify、同格/跨格、塔逃離與 ignore、正負邊界及密集群；64固定種子 10兵、6輪合成場景。非完整對局，不能單獨證明新方案正確。
3. paid-fairness.mjs：1500/1201/929/1169 四快照每組120步及起始，共1936席次，已購=部署+待部署+放棄，待部署等於 wave 實際個數，活躍+待部署 ID 唯一。1500尾部仍有10兵等待；非全軍完成驗證。
4. 現版與 witness 的逐步完整狀態、所有有序事件比對由效能研究主工作另行測試。

從 bc_perf_next 目錄重現：
  BC_PINS=. BC_SEALED_OUT=phase4/history/sealed-NEW.jsonl runtime/node_modules/node/bin/node --experimental-detect-module phase4/history/sealed-ground.mjs current phase4/witness
  runtime/node_modules/node/bin/node --experimental-detect-module phase4/history/ground-api.mjs
  runtime/node_modules/node/bin/node --experimental-detect-module phase4/history/paid-fairness.mjs

後兩項會覆寫現有 JSON；保存原收據後再執行。具體路徑與快照需已恢復，不能視為自帶完整原始碼的單一檔案。
