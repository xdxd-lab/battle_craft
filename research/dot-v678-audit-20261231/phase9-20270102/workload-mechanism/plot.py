from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
r={v["label"]:v for v in json.loads(Path("receipts.json").read_text())["rows"]}
units=sorted(json.loads(Path("inputs/912.json").read_text())["units"],key=lambda u:u['id'])[:900]
units=sorted(units,key=lambda u:(u['x'],u['z'],u['id']))
im=Image.new("RGB",(1670,1020),"#f6f6f1");d=ImageDraw.Draw(im)
def font(n,b=False):return ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold' if b else 'Regular')+'.ttc',n,index=3)
def txt(p,s,n=25,b=False,c='#182a32'):d.text(p,s,font=font(n,b),fill=c)
txt((58,28),'十字對衝｜同樣 900 個位置，隊伍如何相遇？',46,True)
txt((60,102),'每點一兵，四席分為兩隊；座標、總兵量、兵種在各組內固定，只更改隊伍標籤。',25)
blue,orange='#267d9b','#bf643f'
for i,(na,pattern) in enumerate([(450,'region'),(450,'interleave'),(855,'region'),(855,'interleave')]):
 x=55+(i%2)*810;y=172+(i//2)*380;d.rounded_rectangle((x,y,x+776,y+354),16,fill='#ffffff',outline='#d6ddd9',width=2)
 txt((x+20,y+13),('450 : 450' if na==450 else '855 : 45')+'  ·  '+('按位置分隊' if pattern=='region' else '鄰近敵我交錯'),31,True)
 cx=x+196;cy=y+201;sc=3.6
 d.line((cx-145,cy,cx+145,cy),fill='#cedcd7',width=2);d.line((cx,cy-145,cx,cy+145),fill='#cedcd7',width=2)
 for k,u in enumerate(units):
  a=k<na if pattern=='region' else (k+1)*na//900>k*na//900
  px=cx+u['x']*sc;pz=cy+u['z']*sc;d.ellipse((px-1.75,pz-1.75,px+1.75,pz+1.75),fill=blue if a else orange)
 g=r['x-zergling-'+str(na)+'-'+pattern]['stepRows'][0];a=r['x-wraith-'+str(na)+'-'+pattern]['stepRows'][0]
 txt((x+365,y+84),'第一步｜全異化蟲',21,True,'#39565d');txt((x+365,y+121),f"地面格搜尋  {g['blocked']:,} 次",27,True)
 txt((x+365,y+165),f"持有效敵方目標  {g['liveFoe']} / 900",23)
 txt((x+365,y+220),'第一步｜全死靈式戰機',21,True,'#39565d');txt((x+365,y+258),f"避讓配對  {a['airNonSelf']:,} 次",27,True)
txt((58,931),'藍：A 隊　橙：B 隊　｜　顯示 X 排序組；Z 排序另測方向一致。',24,True)
txt((58,970),'正式 v6-79 模擬器，合成測試、首步未陣亡。數字為實際工作次數，不是毫秒或 FPS。',21)
im.save('BattleCraft_900_接敵分布實驗.png',optimize=True)

