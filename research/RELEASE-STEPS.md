# 新增版本要改哪些地方

以 v6-76／F77 → v6-77／F78（`a409d44..80f15bc`）為例，以下模組均在 `dev02-four-seats/`。

1. 判定有變時，在規則模組（例 `combat.mjs`）新增 `TOWER_ESCAPE_VERSION = 78` 這類常數，依對局版本啟用，保留舊版行為。此例也改了 `defense-tower.mjs`、`ground-occupancy.mjs`。`sim.mjs` 匯入、匯出常數並登記 `GEOMETRY`，保留原有 `VERSION`。`main.js` 的 `MATCH_VERSION` 白名單加入新常數。
2. 在 `build.py` 將 `DRAFT` 設為比 `PUBLISHED` 末列更新的一列。欄位參照已發布的 `(77, 78, '加購砲塔下的部隊脫困', 106)`，依序為 v6 子版號、對局格式、副標、版本化 URL 數。新模組先從 v6-69 的 import map 排除，再於 `next_page` 用 `if version == NN` 在首用版本插入，每新增一個模組，該版的版本化 URL 數加一（參照 `halo-cap.mjs`、`halo-air-finder.mjs`）。漏插可能仍建置成功，須核對新入口的 import map 含該模組。v6-24、v6-49 HTML 是輸入檔，勿刪。
3. `npm run build` 產生入口 `battle_craft-v6-77.html` 和由 `verify-record-worker.mjs` 打包的 `verify-record-v677.worker.mjs`。已有 worker 會略過，定稿前先刪除草稿 worker 並重建，再將該列移入 `PUBLISHED`、設回 `DRAFT = None`。發布前若再改規則，先將該列移回 `DRAFT`，再刪除草稿 worker 並重建。定稿後再建置，核對 `data-match`、`data-record-worker`、`?v=677` 及歷史檔案無變動。已發布 worker 缺檔須從 Git 還原。
4. 在 `qa-verify-record.mjs` 加入新格式正例，未知版本反例移至下一號。新增如 `qa-tower-escape-v677.mjs` 的回歸測試，在根目錄 `package.json` 登記指令。依 [AGENTS.md 的「建置與驗收」](../AGENTS.md#建置與驗收) 驗收並跑 `npm run test:v676`、`npm run test:v677`，涵蓋前後兩版。
5. 更新根目錄 `index.html` 的主入口、上一版連結與說明、`README.md` 首行「最新正式版」連結與版本史及 `research/STATUS.md` 交接。新入口與 worker 一併提交。
