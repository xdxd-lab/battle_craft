# Poly Haven 材質（CC0）

DEV02 地板與場外背景用：標準地表內嵌 512 地板與 1K 背景，精緻地表內嵌 `hi/`。1K 地板現僅作 512 的縮製來源，2K 背景未被遊戲或建置引用，已從主線移除，以下保留舊檔位置與雜湊。2026-11-26 由 `api.polyhaven.com/files/<id>` 列出的 dl.polyhaven.org 網址下載，下載後 md5 與該 API 回傳值相符。CC0（公共領域貢獻），可商用、可於公開儲存庫再散布，不需署名；作者為 Rob Tuytel。

| 檔案 | 來源 | 實際尺寸 | 解析度 | 位元組 | md5 |
| --- | --- | --- | --- | --- | --- |
| painted_concrete_02_diff_1k.jpg | [painted_concrete_02](https://polyhaven.com/a/painted_concrete_02) | 4 m | 1024² | 464,745 | f43a3fad6f643e46622e903cb559112c |
| painted_concrete_02_rough_1k.jpg | 同上 | 4 m | 1024² | 621,110 | 247420674c3beb41903c54ad3c2d25d9 |
| aerial_asphalt_01_diff_1k.jpg | [aerial_asphalt_01](https://polyhaven.com/a/aerial_asphalt_01) | 30 m | 1024² | 635,143 | b41fc0114556f15fe59b260cf0978b89 |
| [aerial_asphalt_01_diff_2k.jpg（歷史檔）](https://github.com/xdxd-lab/battle_craft/blob/40b15c48c5c16debb045e1991379a1086f7510da/assets/polyhaven/aerial_asphalt_01_diff_2k.jpg) | 同上 | 30 m | 2048² | 2,802,005 | 4cb311fc7638c0b1d5e9641ca9c6ea78 |

`painted_concrete_02_diff_512.jpg`（37,178 B，md5 bfeb9910f994311ec6ab47431f891004）與 `_rough_512.jpg`（81,421 B，md5 f31523bf31f8cfe45da4d0b8a0120cfc）由上列 1K 檔以 macOS `sips -Z 512`、JPEG 品質 88 縮製；Poly Haven 不提供 512。重新壓縮使它們比官方檔小得多，檔案大小的比較並非同一壓縮條件。

## hi/（DEV02 高細節）

由 2026-11-26 取得的官方 2K／4K JPEG 以 macOS `sips` 重新壓縮（尺寸不變）：地板三張品質 80，背景 4K 品質 45。來源同上（CC0，Rob Tuytel）。重新壓縮會損失細節，與官方原檔不同。

- `floor_diff_2k.jpg`
- `floor_rough_2k.jpg`
- `floor_nor_gl_2k.jpg`
- `ground_diff_4k.jpg`
