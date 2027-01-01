from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from statistics import median
import csv
P=Path(__file__).resolve().parent;R=P/'receipts'
a=list(csv.DictReader(open(R/'alloc-paired.csv')));m=list(csv.DictReader(open(R/'local-constructions.csv')))
assert len(a)==15 and len(m)==5
def med(k,key):return median(float(x[key])for x in a if x['label']==k)
size=(1380,918);im=Image.new('RGB',size,'#f4f4ef');d=ImageDraw.Draw(im)
def font(n,b=False):return ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold'if b else 'Regular')+'.ttc',n,index=3)
def t(x,y,s,n,color='#172c36',b=False,anc='lt'):d.text((x,y),s,font=font(n,b),fill=color,anchor=anc)
teal='#137e75';gray='#7c8c97';gold='#e3a859';dark='#16343e'
d.rectangle((0,0,1380,214),fill=dark)
t(54,29,'十字對衝  /  效能研究 Q',23,'#98cfbb',True);t(1322,31,'v6-79　9e79e3a',21,'#f1d2a4',False,'rt')
t(51,75,'同樣的地面碰撞判定，少建 165 萬個暫存框',44,'#fcfcf5',True)
t(54,154,'1,500 兵局面，120 個模擬步：局部陣列建構由 1,654,260 次降至 110 次。',25,'#c1dad7')
t(56,251,'整段模擬累計配置量',34,dark,True);t(57,308,'單位：十進位 MB／120 步，V8 GC trace 三次配對取中位。不是瞬間 RAM 佔用。',21)
d.rounded_rectangle((56,358,81,373),5,fill=gray);t(91,355,'正式版',21)
d.rounded_rectangle((190,358,215,373),5,fill=teal);t(225,355,'候選 Q',21)
t(55,405,'起始兵量',19,'#4d626b',True);t(1058,405,'正式 → Q（MB）',19,'#4d626b',True,'rt');t(1316,405,'配置減幅',19,'#4d626b',True,'rt')
for i,k in enumerate(['325','929','1201','1500','1169']):
 y=456+i*65;bm=med(k,'baselineBytes')/1e6;qm=med(k,'QBytes')/1e6;pc=med(k,'allocationSaving_pct')
 if i==3:d.rounded_rectangle((41,y-12,1335,y+43),9,fill='#dcebe4')
 t(56,y+2,format(int(k),','),25,dark,True)
 if k=='1169':t(135,y+7,'留出',15,'#526c71')
 for j,(v,color)in enumerate([(bm,gray),(qm,teal)]):
  start=207;d.rounded_rectangle((start,y+j*18,start+int(v/2100*560),y+j*18+11),4,fill=color)
 t(1058,y+3,f'{bm:,.0f} → {qm:,.0f}',24,dark,True,'rt');t(1316,y+3,f'−{pc:.1f}%',27,teal,True,'rt')
d.line((55,800,1323,800),fill='#bdc9c6',width=2)
t(56,827,'同引擎：Node 1,960 個步序、Chrome 600 個步序無差異。',23,dark,True)
t(56,870,'五場皆為固定研究局面；配置量下降不等於手機 FPS 提升。未改正式版，未與候選 W 疊加。',20,'#50676f')
im.save(P/'BattleCraft_Q_配置里程碑.png',optimize=True)
