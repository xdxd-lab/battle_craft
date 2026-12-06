# 戰鬥音效視角試玩

2026-12-06（台灣時間）。基準 v6-35（391bbd5a69a09a82e5084a57418d1f17c33e8b45），模擬 56。此頁不接正式首頁，v6-35 的網頁入口保留既有混音。

- 普通聲音先按鏡頭內／外與遠近取得聲部。鏡頭內的普通聲也可以取代先前佔位的鏡頭外普通聲，但不搶重要音效；同時聲部上限仍是六。鏡頭外仍可聽，越遠越輕，不再另加全場 80 ms 限制。
- 只按目前鏡頭投影，不依購兵列或說明欄是否蓋住判定優先；不改購兵列的透明度或造成版面變動。
- 開火聲用射手位置；命中和爆炸仍用落點。保留分區去重、過時不補播、最後一隻的原優先、主城與技能提示。沒有更換素材，也不更改對局、時鐘或重播。
- 本機啟動：在儲存庫根目錄執行 python3 -m http.server 8000，開啟 dev02-four-seats/battle_craft-audio-focus-lab.html。回歸：npm run build、node dev02-four-seats/qa-combat-audio.mjs、node dev02-four-seats/qa-audio-play.mjs、npm run test:clock。尚無手機聆聽或效能結論。
