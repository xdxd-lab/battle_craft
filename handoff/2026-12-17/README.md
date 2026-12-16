# 十字對衝｜正式版與本機試玩交接（2026-12-17）

## 正式版

本分支以 `5f8ea82e84a1cd805ca7733628d964724ceebdcd` 為基準，包含與 GitHub 主分支相同的正式版原始碼、已保存的歷史版本、測試、素材與研究文件。交接內容另置，不改正式站。

- [正式版 v6-60](../../dev02-four-seats/battle_craft-v6-60.html)
- [專案 README／本機建置](../../README.md#本機建置)
- [線上正式站與歷史入口](https://xdxd-lab.github.io/battle_craft/#history)
- [v6-45a 不等待獨立試玩原始碼與報告](https://github.com/xdxd-lab/battle_craft/tree/50d4c1d7065eb278b4fbddb3f32d964762b98445)

在本機用外掛做正式版掃描時，從專案根目錄掃描 `dev02-four-seats/` 與 `research/`；下方的試玩快照不是正式版，不要當作替換檔。

## 本機試玩

- [空軍出生試玩：說明與完整遊戲資料夾](playtests/air-spawn/README.md)。在本機進入 `handoff/2026-12-17/playtests/air-spawn`，執行 `python3 -m http.server 8000 --bind 127.0.0.1`，瀏覽 `http://127.0.0.1:8000/play/`。使用可啟動 WebGL 的瀏覽器。
- [v6-26 Safari 暫停測試原始碼分支](https://github.com/xdxd-lab/battle_craft/tree/f21807254069a377ce9d4c07e623b4ab73454222)及[正式修正說明](../../research/BC-V6-26-SAFARI-PAUSE.md)。另保留兩份[原始 Safari 試玩 ZIP](playtests/safari/README.md)，每份拆為兩片；合成後會核對原始 SHA-256。

## 美術與介面參照

- [場景信標：標準與高面數 Blender、GLB、預覽與生成腳本](art/signal-beacon/README.md)
- [畫面、視角與 Blender 轉台預覽](media/)
- [3D_Assets 十字對衝資產庫](https://github.com/xdxd-lab/3D_Assets/tree/main/battle_craft)

## 不納入

保留近期效能實驗、包含或混有該類資料的候選與量測附件，不與這份正式版及試玩交接一起公開。不附《怒火燎原》原始遊戲檔或第三方地圖檔；既有素材授權與署名仍以來源檔及專案說明為準。

## 玩法候選

- [v6-33 聖甲蟲預判交接補丁](gameplay/v6-33-scarab/)，只供比對，請勿直接套在 v6-60。
