from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import csv,json
P=Path(__file__).resolve().parent;R=P/'receipts';im=Image.new('RGB',(1380,900),'#f4f4ef');d=ImageDraw.Draw(im)
def f(n,b=False):return ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold'if b else 'Regular')+'.ttc',n,index=3)
def t(x,y,s,n=22,c='#19313b',b=False,a='lt'):d.text((x,y),s,font=f(n,b),fill=c,anchor=a)
dark='#16343e';teal='#137e75';slate='#81939c';amber='#be8844';red='#b65e3b';labels=json.loads((R/'selected.json').read_text())['chosen'];pairs=list(csv.DictReader(open(R/'paired-blocks.csv')));sums=list(csv.DictReader(open(R/'paired-summary.csv')))
d.rectangle((0,0,1380,181),fill=dark);t(54,27,'十字對衝  /  W 獨立高兵量留出',25,'#9bd8c7',True);t(1326,29,'v6-79 · 9e79e3a',20,'#f4d3aa',False,'rt');t(53,78,'另一批局面，碰撞省算是否真的省時間？',43,'#f7f8ef',True);t(54,137,'六輪三臂平衡順序；只測模擬，未聲稱手機畫面 FPS。',23,'#c7dcda')
for i,x in enumerate(labels):
 y=208+i*307;row=json.loads((R/f"work-{x['name']}.json").read_text());strict=json.loads((R/f"strict-{x['name']}.json").read_text());s=next(a for a in sums if a['name']==x['name']and a['metric']=='cpuMsPer')
 title='新四席 AI 自然局'if x['scope'].startswith('fresh natural') else ('新合法購兵均勢局'if x['scope'].startswith('fresh legal')else'封存合法購兵留出')
 d.rounded_rectangle((45,y,1335,y+289),13,fill='#fffdfa',outline='#cbd6d2',width=2)
 t(76,y+21,title+' — '+str(x['live'])+' 兵',31,dark,True);t(1299,y+26,f"seed {x['seed']} · t{x['tick']}",20,slate,False,'rt')
 t(77,y+67,f"初始 A/B：{x['teams']['A']}/{x['teams']['B']}，地面 {x['ground']}",22)
 t(77,y+115,'精確相交的減幅',20,'#52656d');t(76,y+150,f"{row['shapeSavingPct']:.1f}%",40,teal,True);t(77,y+205,'直接量工作數，不是FPS',19,'#52656d')
 t(440,y+110,'CPU 配對少用',20,'#52656d');gain=float(s['medianSaving_pct']);aa=float(s['noiseAA_median_pct']);wins=int(s['wins']);ok=wins>=5 and gain>aa
 t(438,y+150,f'{gain:+.1f}%',40,teal if ok else red,True);t(440,y+205,f'{wins}/6 勝；A/A {aa:.1f}%',21)
 t(846,y+110,'六組各自 CPU 省幅',20,'#52656d')
 z=[float(a['savingPct'])for a in pairs if a['name']==x['name']and a['metric']=='cpuMsPer'];mx=max(15,max(abs(v)for v in z)*1.05,aa*1.05);cx=1042;scale=219/mx;d.line((cx,y+146,cx,y+254),fill='#8da09e',width=2)
 for j,val in enumerate(z):
  a=y+153+j*17;v=cx+val*scale;d.rounded_rectangle((min(cx,v),a,max(cx,v),a+9),4,fill=teal if val>=0 else red)
 t(823,y+258,f'慢 {(-mx):.0f}%',16,slate);t(1262,y+258,f'快 +{mx:.0f}%',16,slate,False,'rt')
 t(77,y+255,('依先驗門檻，本場支持省 CPU' if ok else '依先驗門檻，不足宣稱穩定省 CPU'),19,teal if ok else red,True)
d.line((53,830,1327,830),fill='#bfcbc9',width=2);t(54,849,'兩場各自全狀態／有序事件一致，舊57組重播重新通過。僅留研究候選，不改正式版。',20,'#4f6269')
im.save(P/'BattleCraft_W_新局留出里程碑.png',optimize=True)
