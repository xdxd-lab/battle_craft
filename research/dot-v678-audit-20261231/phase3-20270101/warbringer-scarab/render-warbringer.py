from PIL import Image,ImageDraw,ImageFont
import json
from pathlib import Path
rows=[json.loads(x) for x in Path('damage.jsonl').read_text().splitlines()]
im=Image.new('RGB',(1260,970),'#F4F5EF');d=ImageDraw.Draw(im)
def txt(x,y,s,n=28,color='#213731',bold=False):
 f=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold' if bold else 'Regular')+'.ttc',n,index=3)
 d.text((x,y),s,font=f,fill=color)
def num(x):return f'{x:,.3f}'.rstrip('0').rstrip('.')
txt(53,35,'聖甲蟲出發後，該不該跟母體換靶？',53,bold=True)
txt(55,119,'四局固定 F79｜961 枚聖甲蟲之中，213 枚在飛行中遇到母體另選活敵。',29)
for y,seed,start in [(195,4019,618),(420,7907,617)]:
 a,b=[r for r in rows if r['seed']==seed and r['tick']==start]
 d.rounded_rectangle((50,y,1210,y+195),radius=15,fill='white',outline='#CCD9CD',width=2)
 txt(73,y+12,f"種子 {seed}  ·  第 {start} 拍  ·  聖甲蟲 #{a['id']}",28,bold=True)
 for i,(r,label,col) in enumerate([(a,'正式：仍追原靶','#006656'),(b,'副本：改追母體新靶','#944B30')]):
  yy=y+58+i*53;txt(74,yy,f"{label} #{r['target']}",28,col);txt(510,yy,f"第 {r['at']} 拍引爆",27,col);txt(775,yy,f"{r['units']} 名合計失血 {num(r['actual'])}",27,col,True)
 txt(74,y+154,'只改已發射投射物的綁定目標；兩個敵人都還存活。',22,'#4D625A')
txt(52,659,'留出驗證：同拍爆炸，也不保證打掉相同血量。',34,bold=True)
txt(54,727,'種子 10091：1,075 → 1,550；種子 13709：1,225.25 → 800.219。',28)
txt(54,792,'相反地，原靶已失且已鎖死的 4 例：只改 ID，所有受害者損血與 150 拍後狀態相同，',25)
txt(54,831,'但事件記錄的目標仍不同。因此重播要同時比對狀態與事件。',25)
txt(54,908,'每枚逐一核帳，生命值最低以 0 計；這些樣本護盾、建物傷害皆 0。不是 2009 原版 HP。',23,'#52655C')
im.save('warbringer-milestone-verified.png')
