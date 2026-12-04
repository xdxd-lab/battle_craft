# v6-26 暫停試玩

2026-12-04（台灣時間），基準 v6-25 / `0dd25451a967f1c6e6e49658f09651403ee88224`；維持模擬／重播格式 46。這是試玩候選，尚未取代正式版。

- 雲端 Linux Playwright WebKit 可重現：按住空白鍵，重複的 keydown 會把剛暫停的對局切回遊玩；另一個原生按鈕有焦點時，空白鍵會啟動該按鈕而不是暫停。舊版在相同環境的標準畫質下可用左上按鈕暫停和繼續，未重現 macOS Safari 滑鼠點擊失效。
- 候選用 Esc 作為備援，即使焦點在另一個按鈕上也能切換；空白鍵保留原生按鈕操作，不在編輯欄或輸入法組字時接管。長按不重複切換。暫停按鈕只有在文字或停用狀態真的改變才更新；鍵盤啟動時保留焦點。沒有改時鐘、礦收入、出手、兵種或重播格式。
- 真實瀏覽器輸入回歸 `qa-web-pause-v626.mjs`：Playwright WebKit／Linux，WebGL 對局、標準畫質。驗證滑鼠按鈕、Space、重複 Space、其他按鈕焦點的 Esc、Enter／Space 原生互動，及暫停時 tick 不變、遊玩時按鈕不被反覆重寫。未在 macOS 實機 Safari 驗證。

在 repo 根目錄以 `python3 -m http.server 8751 --bind 127.0.0.1` 提供候選頁；另個終端執行 `node dev02-four-seats/qa-web-pause-v626.mjs`（需 Playwright WebKit；可用 `PLAYWRIGHT_PACKAGE` 指向既有安裝）。

## 滑鼠點擊補強

使用者確認問題是 macOS Safari 的滑鼠點擊，不是空白鍵。候選由「只等瀏覽器的 click」改為：主要滑鼠按鍵在暫停鍵上按下、且在按鈕內放開即可切換；隨後的 click 不再切換第二次。拉到按鈕外放開不切換，鍵盤、輔具和不支援 Pointer Events 的瀏覽器仍保留 click 路徑。不能以 Linux WebKit 的結果斷言 macOS Safari 是漏送 click；Safari 實機仍待驗。

Linux Playwright WebKit 於 1440 × 900、高畫質的公開版原始程式重現：滑鼠按下與放開皆命中暫停鈕，收到 pointerdown／pointerup 與 mousedown／mouseup，但沒收到 click，對局繼續。相同引擎、尺寸與畫質的候選在同樣收到放開事件、未見 click 的情況立即切換成「繼續」且停止模擬。標準畫質另驗證會正常收到 click 時不重複切換、拉出按鈕取消，以及鍵盤與原生按鈕行為。此為雲端重現，不等於確認 Mac Safari 的實際觸發條件。
