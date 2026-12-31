# 《十字對衝》交接給 Dot｜2026-12-31（台灣時間）

由本機團隊（Claude Code 與 Codex）交回。上一份交接是 2026-12-26 Dot#2 的研究分支。

## 現況

- 正式版 **v6-78**，模擬／重播格式 **F79**，`main` 為準，GitHub Pages 已部署。發布合併提交：`3fa6b41`。
- 本次起點是 `a409d44`（v6-76／F77）。下一個可用版號是 v6-79／F80。
- 沒有未推送的程式。先讀 [AGENTS.md](../AGENTS.md) 和 [STATUS.md](STATUS.md)，出新版前讀 [RELEASE-STEPS.md](RELEASE-STEPS.md)。

## 取捨原則

使用者確認：**玩法以原版內容為準**。外掛、工具或審查的建議只供參考。偏離原版的地方要標明是網頁版設計，由使用者決定。

## 這次完成的事

| 內容 | PR | 紀錄 |
|---|---|---|
| v6-77／F78：部隊能走出壓住自己的砲塔，空軍規則說明更正，`test:v650` 修正 | [#104](https://github.com/xdxd-lab/battle_craft/pull/104) | [STATUS](STATUS.md) |
| `build.py`：v6-69 起改用版本表，核對替換次數，已發布 worker 遺失就報錯 | [#105](https://github.com/xdxd-lab/battle_craft/pull/105) | [RELEASE-STEPS](RELEASE-STEPS.md) |
| 協作規則集中在 `AGENTS.md`，發版步驟獨立成檔，舊版可成對復原 | [#106](https://github.com/xdxd-lab/battle_craft/pull/106) | [備份與復原](agent-docs-archive/README.md) |
| v6-78／F79：砲塔先打能攻擊基地的敵人，另含四項不影響行為的整理 | [#107](https://github.com/xdxd-lab/battle_craft/pull/107) | [STATUS](STATUS.md) |
| 異形蟲攻擊時鐘候選：查明漏重掃的原因，**不採用** | #104 | [研究紀錄](zergling-clock-candidate-20261231/README.md) |
| #5 原論壇附件：完成比對並關閉 | — | [#5](https://github.com/xdxd-lab/battle_craft/issues/5) |

## 請留意與原版的差異

1. **v6-77 的砲塔脫困是網頁版設計，不是原版行為。** 原附件購塔觸發 #42～53 在建塔前對塔槽執行 Kill Unit At Location，也就是清掉該處單位。網頁版改成讓部隊走出來。實際效果未在原版客戶端驗證。**是否改為照原版清場，使用者交由 Dot 決定。** 要改就需要新格式，並保留 F78、F79 的重播判定。
2. **v6-78 只採用已有定論的部分。** 跨威脅級的選靶已接近 OpenBW 元件結果。同級初次選靶的走訪順序、警戒相位與共享亂數仍與原版不同，見下節。

## 未結的研究

完整清單在分支 [`research/handoff-dot2-20261226-library-delta`](https://github.com/xdxd-lab/battle_craft/tree/research/handoff-dot2-20261226-library-delta) 的 `research/archive-20261225/`，先讀其中的 `BC-MILESTONES-BACKLOG-20261226.md`。該分支含約 300 MB 的分割封存檔，刻意不併入 `main`，以免拖慢 Pages。請勿刪除。

| 項目 | 目前結論 | 下一步 |
|---|---|---|
| 砲塔同級初選、警戒與首發相位 | 原版先走訪 16 個候選並用共享亂數，網頁取最近者 | 先取得單塔、同一目標的完整出手時序，再談發布 |
| 巨人砲座與車體分開索敵 | 差異已證實。網頁只有一個朝向，模型也未拆開砲座 | 需同時改指令、冷卻與模型 |
| 受擊後換靶 | 網頁的部隊被打完全不反應，選靶由所有兵種共用 | 補原版整局證據，再逐兵種評估 |
| 異形蟲攻擊時鐘 | 准射與冷卻全程吻合由 42 增至 60（共 112 組），選靶吻合由 16 增至 32，但整局攻擊次數下降 | 先解決目標死亡後的重新搜尋 |
| 聖甲蟲繞路、掠奪者路口、自殺蟲時序 | 各候選都有反例 | 依 12-26 紀錄接續 |
| 跨瀏覽器重播 [#76](https://github.com/xdxd-lab/battle_craft/issues/76) | 未解。`test:browser:replay` 預期退出 1，26 列與 STATUS 參照表相同 | 保留嚴格斷言 |
| 多人連線、戰爭迷霧 | 暫緩。`research/multiplayer-free-host-20261229` 只是規劃，未獲准實作 | 等使用者決定 |

2009 年附件曾於 2026-11-28 取得並完成分析，但本機沒有留存，論壇於 2026-12-31 回 HTTP 500／503。檔案可能在使用者的 ChatGPT 對話或雲端空間，指紋見[原附件筆記](BC-SPEED-2009-SOURCE-NOTES.md)。沒有它仍可開發，只是無法重跑原圖。

## 遠端分支

2026-12-31 已刪除 87 個 PR 已合併的分支，需要時可從各自的 PR 頁面還原。目前除了 `main`，還有 27 個未合併的分支。

**請保留**

- `research/handoff-dot2-20261226-library-delta`、`research/20261225-complete-archive`、`research/multiplayer-free-host-20261229`：研究封存與規劃。

其餘 24 個都沒有開過 PR，**是否刪除由 Dot 決定**。下面只比對「分支新增的檔案，`main` 是否有同名檔案」，沒有逐一比對內容，也不含只改既有檔案的差異。

**仍有 `main` 沒有的檔案，刪除前請先看（12 個）**

| 分支 | 最後提交 | `main` 沒有的內容 |
|---|---|---|
| `handoff/local-review-20261217` | 12-16 | 234 個檔案：`handoff/2026-12-17/` 的信標模型原檔與兩份 Safari 試玩包等 |
| `dot/v6-18-source-attack-lab` | 12-01 | 21 個檔案：原圖攻擊時序與三個未販售兵種。`BC-V6-43-THREE-UNITS.md` 有引用，建議保留 |
| `dot/speed-road-range-lab` | 11-29 | 16 個檔案：2009 尋路與射程探針。`BC-V6-10-WEAPON-SCALE.md` 有引用，建議保留 |
| `dot/v6-45a-no-local-wait` | 12-08 | 6 個檔案：路口不等待的對照報告與腳本 |
| `dot/v6-29-income-comparison` | 12-04 | 5 個檔案：2009 發礦節奏的對照 |
| `docs/2009-speed-extra-income` | 11-29 | `BC-SPEED-EXTRA-INCOME.md` 與採礦追蹤腳本 |
| `docs/speed-hero-id-audit` | 11-28 | `BC-SPEED-GOLIATH-ZERGLING-IDS.md` |
| `docs/v6-5-cross-playtest` | 11-29 | `BC-V6-5-CROSS-PLAYTEST.md` |
| `docs/v6-7-review` | 11-29 | `BC-V6-7-REVIEW-AGENDA.md` |
| `dot/v6-4-expansion-lab` | 11-28 | 一個 OpenBW 彈道探針 |
| `dot/v6-4-shop-fix` | 11-28 | `qa-v64-shop-fix.mjs` |
| `dot/v6-33-scarab-prediction` | 12-05 | 一個預覽頁 |

**新增的檔案 `main` 都有同名檔，可能已被後續版本取代（12 個）**

- `docs/v6-4-unit-names`、`dot/v6-13-speed-stats`、`dot/v6-14-opening-defense`、`dot/v6-combat-candidate`、`dot/v6-special-lab`
- `dot/v6-defense-13`、`dot/v6-defense-15`、`dot/v6-defense-16`、`dot/v6-defense-17`、`dot/v6-defense-lab`、`dot/v6-defense-quick-confirm`、`dot/v6-defense-visibility`

## 接手時容易踩到的地方

- **快取混用**：Pages 快取 10 分鐘。不要讓既有模組從另一個既有模組新增具名匯入，否則發布後短時間內上一版可能無法啟動。新格式常數可由 `sim.mjs` 自行宣告，參照 `SCARAB_FIDELITY_VERSION` 與 `TOWER_THREAT_VERSION`。
- **狀態鍵序**：`digest()` 雜湊 `JSON.stringify(state)`，舊格式不可新增欄位或改變鍵的建立順序。
- **dev05 舊差異**：`npm run build` 會改到 `dev05-layout/battle_craft-dev05-layout.html`，它從 2026-11-27 起就沒有重建。目前做法是還原、不提交。
- **基準就失敗的舊測試**：`qa-prep-v657.mjs` 與 `qa-art-shop-order.mjs` 在 `1c4d8ae` 已會失敗，不在 `npm test` 內，未修。

## 驗證範圍

Node.js 20.18.0、Chrome 159（macOS）。各版實測結果見 [STATUS](STATUS.md)。未驗證：原版客戶端、實體手機、Safari、所有擁擠排列。
