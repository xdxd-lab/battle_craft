# BattleCraft 三叉訊標｜原型 01

2026-12-03（台灣）。三支金屬護臂包覆青色信標核心。標準版保留同一輪廓、配色、燈帶和青色核心；高細節版增加散熱孔、扣件和導角。這是候選素材，尚未接入遊戲或發布。

## 結構與來源

- 兩版尺寸：1.56 × 1.56 × 2.00 m。原點為底部中心。Blender：Z-up；GLB：Y-up；1 單位＝1 m。
- 用 Blender 4.3.2 為 XD XD 專案製作的原創原型；無第三方模型、貼圖、字型或付費外掛。正式公開前依專案流程確認署名與授權。
- .blend 內有獨立的預覽燈光、地板、攝影機；GLB 只包含訊標，未採 Draco 壓縮。材質色與發光內嵌，不依賴外部貼圖。
- 目標目錄：3D_Assets/battle_craft/structures/beacon/。

## 在指定雲端重跑

先在可讀寫工作目錄解壓。建置會覆蓋本原型的交付檔；只驗收既有檔案時，直接執行 verify.py。

    blender --version
    blender --background --factory-startup --threads 4 --python-exit-code 1 --python build.py
    blender --background --factory-startup --threads 4 --python-exit-code 1 --python verify.py
    node verify-three.mjs /path/to/battle_craft/vendor

最後一行為選做，使用 Node 22+ 和《十字對衝》原本的 Three.js。CPU 預覽使用 Cycles，不需 OpenImageDenoise。測試檢查網格面數、尺寸及預覽相機等不混入交付模型。點亮、點擊區、碰撞與四席實際配色尚未接遊戲驗證。正式 Codex Cloud 還未複驗。
