# F77 異形蟲 frameOnly 任意停止步重播驗證門檻
2026-12-26 台北10:20。固定正式 v6-76/F77 a409d44f623527cd03daec7b0489be03a986a64f。此前「來源幀前進時完全相同，無來源前進步存在暫態 foe 差異」的5場 strict parity 控制之延伸。**正式版不改，不發布研究候選。**

## 方法及結果
- 以同一組實際合法購兵/AI輸入，於5個已發現首差步前一、當步、後一，分別從 F77 stock 和真正套用 frameOnly 的 lab loader 生成完整6欄 JSON 對局紀錄。不是只替換哈希或手工修改物件欄位。觀察器 studyClock 為非列舉屬性，不進入 digest。真正的正式 pinned verify-record-v676.worker.mjs onmessage 用於原封不動驗證每份紀錄，原始 worker 沒改。另以相同候選loader重新執行每筆候選輸入，成功核對候選摘要。沒有發布可接受新版本的worker。
- 原版紀錄15/15通過。候選5個無來源幀前進首差步的紀錄，全部被正式F77拒絕（mismatch）；同樣五場前後相鄰來源進展步共10/10接受。候選重跑15/15一致，全部有序事件與stock一致。
- 真候選生成結果的字面雜湊如下。本地獨立驗證時發現，先前用手動替換欄位所得的暫時摘要字串未在本次固定worker重現，因此不作為正式回歸golden；然而5筆具體物件 foe 變動與首差步完全一致，且以實際候選的真摘要再現了正式重播拒絕。以本次產出的完整6欄JSON為可重跑fixture。

|seed|web tick|stock digest|frameOnly digest|異形蟲ID/foe差異|
|---:|---:|---|---|---|
|71|243|01b48116|a7ca3ece|8: 33→0|
|143|253|d045c132|f375d5cf|4:33→0、10:22→0、30:8→0、34:12→0|
|811|238|71fcbf91|09a403af|24:6→0|
|953|999|503ac5ed|c3f5286b|280:81→43|
|91|340|bbaa755f|03beff5c|9:34→0|

## 發版決策
- 這是一個真實的資料相容性反例：即便全部有來源幀前進步、後續事件與末格相符，也不能沿用F77的同一紀錄格式/語義發新候選。用戶可在任意web步下載紀錄，並非只能來源幀前進時。
- 任何後續正式發版須保留舊重播語義，新語義分版，版本號/資源/worker依賴一致；新舊記錄在任意停止步分別走其正確驗證器；不能刪除被雜湊欄位、規避採樣點、改下載時機或放寬匯入判定來使測試過關。這不是實際玩法或2009原版吻合的證據，也未做手機性能測試。
- 來源：正式下載與驗證：[main.js](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/main.js#L1418-L1423)、[worker](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/verify-record-v676.worker.mjs)。

重跑：取得合法 pinned F77 code，Node24；node --import ./web-hook.mjs run.mjs /path/to/dev02-four-seats results。只附自寫lab hook、測試程式與自生成模擬記錄，不含完整引擎源碼或原版遊戲素材。
