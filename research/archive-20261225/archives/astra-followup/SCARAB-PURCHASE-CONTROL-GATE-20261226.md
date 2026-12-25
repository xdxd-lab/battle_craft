# 聖甲蟲新塔碰撞通知候選：購塔前置條件補充（2026-12-26）
Dot#2 研究備份；正式 v6-76/F77 不變。第五輪強制生塔的陽性結果只證明原生物件機制，不證明真正購塔流程能觀察到該重疊。

## 已確認的靜態差異
- 2009 原附件 TRIG #42–53 的順序是扣500礦、旗區Civilian、64×64額外塔槽（All Players / Any unit）的 Kill Unit At Location、建立塔。四席槽 MRGN #50/52/54/56。參見 [原附件的靜態解析](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/research/BC-V6-TURRET-HISTORY.md#%E5%8E%9F%E9%99%84%E4%BB%B6%E8%B3%BC%E8%B2%B7%E6%9B%BF%E6%8F%9B%E8%A6%8F%E5%89%87)。
- 未偏移槽中心時，以最大加購塔±24 px及聖甲蟲框外延約2–3 px估算，重疊物件的整框會落在槽內±29 px，64×64區很可能先涵蓋該物件。這不證明 Kill 真正會選中聖甲蟲；elevation、物件旗標、判定框邊界、移除時序與實際建塔位置偏移都需驗證。
- [F77 buyTower](https://github.com/xdxd-lab/battle_craft/blob/a409d44f623527cd03daec7b0489be03a986a64f/dev02-four-seats/defense-tower.mjs#L101-L115) 在固定槽建立新物件 ID，沒有原附件預清除。固定 [OpenBW trigger dispatcher](https://github.com/OpenBW/openbw/blob/4b046d5/bwgame.h#L18255-L18305) 未實作 action23；[action44](https://github.com/OpenBW/openbw/blob/4b046d5/bwgame.h#L18404-L18414) 會先做 [tile snap 與 can_place_building](https://github.com/OpenBW/openbw/blob/4b046d5/bwgame.h#L18073-L18106)。[重疊通知](https://github.com/OpenBW/openbw/blob/4b046d5/bwgame.h#L16183-L16194) 設旗標，而不是立即傳送。不能將未知的 Kill 語義以 Remove 代替。

## 網頁負控制（獨立背景檢查）
固定 v6-76/F77 replay worker，四席原始 NPC 種子17/587/65003，各4,200 ticks、無注入指令。939 distinct Scarabs，13,557未啟動未失靶的 tick結尾樣本，距仍存活席中假定最大塔槽的最大軸框距都大於24 px；各組最小519/533/239 px。沒有加購塔，也沒有席位被擊敗。End-state checksum: 4b2d6c3d / 69699e20 / f4fcb65f。這是負覆蓋，不是人類攻城對局的發生率估算；不據此否定有可能重疊。

## 下次研究的具體放行條件
同一快照比較「購塔前清除開／關」×「新生碰撞通知開／關」，保留第5輪強制生塔為陽性控制；真正購買必須首先確認 placement 成功及實際槽位。記錄原靶/新塔ID，clear 命中對象、存活/索引/指令旗標、通知是否真的執行、下一次移動、引信/命中。包含槽外原靶、活著重疊聖甲蟲、邊緣存活例、空槽、一般地面/空中單位的負對照。缺原圖與合法資料只能做合成，不能聲稱2009客戶端。若相容前置清除或合法落位使陽性見證不能出現，則保留為元件證據，不因此修改正式購塔。不要擅自加入大範圍清除。
