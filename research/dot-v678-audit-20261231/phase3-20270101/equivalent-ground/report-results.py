from pathlib import Path
import math,json,statistics as st,csv,sys,io,base64
from PIL import Image,ImageDraw,ImageFont
d=Path('new_ground'); h='--holdout' in sys.argv; preview='--preview' in sys.argv
def rows(p):return [json.loads(x) for x in p.read_text().splitlines() if x]
raw=rows(d/'bench.jsonl');assert len(raw)==108
if h: raw+=rows(d/'holdout-bench.jsonl');assert len(raw)==124
assert len({(r['fixture'],r['round'],r['name']) for r in raw})==len(raw)
groups=[('legal900','929 兵','異形蟲・雙方均衡'),('mixedLegal1200','1,201 兵','混編・四座購買塔'),('extreme1500','1,500 兵','自然晚局・25 對 1,475')]
if h:groups.append(('seed20270101t6000',f"{json.loads((d/'holdout-verify.json').read_text())['initial']:,} 兵",'預先鎖定自然中盤'))
def med(a):return st.median(a)
def gain(a,b):return [100*(1-x/y) for x,y in zip(a,b)]
stats=[];data=[]
for key,title,label in groups:
 rr=[r for r in raw if r['fixture']==key];held=key.startswith('seed');reps=4 if held else 6
 assert len(rr)==reps*(4 if held else 6) and len({(r['initial'],r['ending'],r['events'],r['digest']) for r in rr})==1
 arms={k:sorted([r for r in rr if r['name']==k],key=lambda x:x['round']) for k in {r['name'] for r in rr}}
 for k,v in arms.items():
  assert [r['round'] for r in v]==list(range(reps)) and all(r['steps']==120 and r['warm']==100 and len(r['stepMs'])==120 and r['node']=='v20.18.0' for r in v)
  assert all(sorted(r['stepMs'])[113]==r['p95'] and sorted(r['stepMs'])[118]==r['p99'] for r in v)
 A,B,C,aa1,aa2=('stock','blockA','combo','blockA','blockB') if held else ('stockA','block32','scalarEarly','stockA','stockB')
 cpu=lambda k:[r['cpuMs']/120 for r in arms[k]]
 noise=med([200*abs(x-y)/(x+y) for x,y in zip(cpu(aa1),cpu(aa2))]);s=gain(cpu(C),cpu(B));wins=sum(x>0 for x in s)
 def metric(k,m):return med(r[m] for r in arms[k])
 def over(k):return sum(t>1000/30 for r in arms[k] for t in r['stepMs'])
 for k in sorted(arms):
  for_vs=gain(cpu(k),cpu(B))
  stats.append(dict(fixture=key,arm=k,n=reps,cpu_ms=med(cpu(k)),wall_ms=metric(k,'wallMs')/120,p95_wall_ms=metric(k,'p95'),p99_wall_ms=metric(k,'p99'),over_33ms=over(k),timed_ticks=120*reps,paired_cpu_saving_vs_stock_pct=med(gain(cpu(k),cpu(A))),paired_cpu_saving_vs_block_pct=med(for_vs),wins_vs_block=sum(x>0 for x in for_vs),aa_sym_absolute_noise_pct=noise))
 data.append(dict(key=key,title=title,label=label,held=held,reps=reps,series=s,saving=med(s),wins=wins,noise=noise,cpu=[med(cpu(k)) for k in (A,B,C)],p95=[metric(k,'p95') for k in (A,B,C)],p99=[metric(k,'p99') for k in (A,B,C)],over=[over(k) for k in (B,C)]))
stage='holdout' if h else 'primary'
head=['# F79 地面碰撞等價研究｜'+('含獨立留出' if h else '主測'),'', '固定既有 32 列索敵，再試地面掃掠的純量運算與 X 軸提早排除。正式 v6-78 未變更。','','| 量測起點 | CPU 毫秒：正式／32列／組合 | 組合對32列成對省時 | 較快輪／總輪 | 同碼 A/A | 牆鐘 P95：32列→組合 | P99：32列→組合 | 超33.3毫秒：32列→組合 |','|---|---|---:|---:|---:|---:|---:|---:|']
for t in data:
 fmt=lambda x:'／'.join(f'{y:.2f}' for y in x)
 head.append(f"| {t['title']} {t['label']} | {fmt(t['cpu'])} | {t['saving']:.2f}% | {t['wins']}/{t['reps']} | {t['noise']:.2f}% | {fmt(t['p95'][1:])} | {fmt(t['p99'][1:])} | {t['over'][0]}→{t['over'][1]} / {120*t['reps']} |")
head+=['','主測預定的三場一致改善門檻未過：1,201 與自然 1,500 兵達標；929 兵的增益低於同碼漂移。沒有理由因此改正式玩法，或宣稱組合一定優於單項。','每程序在獨立狀態暖 100 步，再從同一初態量 120 步；固定雲端邏輯核心 6、Node 20.18。CPU 與 P95/P99 是各程序統計再取輪間中位；P99 對 120 步是第 2 慢。主測 A/A 是正式版雙副本；留出 A/A 是 32列雙副本（A 固定為分母）。','配對省時為各輪 100×(1−組合/32列) 的中位，A/A 噪音為各輪 200×|A−B|/(A+B) 的中位；兩者不是信賴區間。未測畫面、多人網路或 Mac/手機 FPS。','原測 13 場：1,740 來源步和 7,399 個有序事件，三個新候選與 32列基線均逐步吻合；171/171 歷史封存、全 70 種受支援舊格式另測 17,760 步／53,280 對照。碰撞函式 5,041,200 次比對無差；不等於改進原版尋路忠實度。']
if h:
 t=data[-1];head.append(f"獨立自然留出固定 seed 20270101、t6000，未按效能挑局。CPU 較快 {t['wins']}/4 輪，省時 {t['saving']:.2f}%，同碼噪音 {t['noise']:.2f}%；這四輪不外推到其他地圖與裝置。")
W=1540;H=300+158*len(data);im=Image.new('RGB',(W,H),'#f7f7f2');z=ImageDraw.Draw(im)
def F(n,b=False):return ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold' if b else 'Regular')+'.ttc',n,index=3)
def txt(x,y,s,n=22,color='#192b32',b=False,anchor='la'):z.text((x,y),s,font=F(n,b),fill=color,anchor=anchor)
txt(50,22,'十字對衝  /  純模擬效能研究',22,'#326e77',True);txt(48,63,'碰撞判定少算一步，每步省下多少？',44,b=True)
txt(50,132,'相對既有 32 列索敵的新增改善；不減兵、不改距離或命中規則。',24)
txt(52,195,'量測起點',24,b=True);txt(320,195,'CPU 成對省時（右為更快）',24,b=True);txt(945,195,'單步牆鐘 P95  /  毫秒',24,b=True)
left,right=322,895;lo=math.floor(min([-10]+[v for d1 in data for v in d1['series']]+[-d1['noise'] for d1 in data])/10)*10;hi=math.ceil(max([20]+[v for d1 in data for v in d1['series']]+[d1['noise'] for d1 in data])/10)*10
X=lambda p:left+(p-lo)/(hi-lo)*(right-left); bl,br=945,1423;pmax=max(50,math.ceil(max(v for t in data for v in t['p95'][1:])/10)*10);Y=lambda v:bl+(br-bl)*v/pmax
for v in range(lo,hi+1,10):
 if v==0 or v in (lo,hi) or v%20==0:txt(X(v),228,f'{v:+d}%' if v else '0%',15,'#617379',False,'ma')
for i,t in enumerate(data):
 y=285+158*i; z.line((50,y-30,1490,y-30),fill='#c9d4d1',width=2)
 txt(52,y-18,t['title'],33,b=True);txt(52,y+30,t['label'],18,'#46616a')
 z.line((left,y+14,right,y+14),fill='#bfccc9',width=2);z.rounded_rectangle((X(-t['noise']),y+1,X(t['noise']),y+27),6,fill='#d5dcdd');z.line((X(0),y-5,X(0),y+33),fill='#708487',width=2)
 for j,a in enumerate(t['series']):
  xx=X(a);yy=y+14+([-9,6,-2,11,-6,1][j]);z.ellipse((xx-5,yy-5,xx+5,yy+5),fill='#34747b')
 xx=X(t['saving']);z.polygon([(xx,y-10),(xx+8,y-2),(xx,y+6),(xx-8,y-2)],fill='#073f49')
 txt(left,y+37,f"中位 {t['saving']:+.1f}%　｜　較快 {t['wins']}/{t['reps']} 輪　｜　A/A {t['noise']:.1f}%",20,'#234c52',True)
 for j,(v,col) in enumerate(zip(t['p95'][1:],['#78949e','#068480'])):
  yy=y-7+j*33;z.rounded_rectangle((bl,yy,Y(v),yy+19),4,fill=col);txt(Y(v)+6,yy-6,f'{v:.1f}',18,b=True)
 xx=Y(1000/30)
 for yy in range(y-12,y+56,9):z.line((xx,yy,xx,yy+5),fill='#925a2a',width=2)
 if i==0:txt(xx,y-49,'33.3',17,'#845125',True,'ma')
foot=H-78;txt(50,foot,'● 每點一輪　◆ 中位數　灰帶 ±同碼噪音（非信賴區間）',19,'#3e5961')
z.rectangle((950,foot+7,970,foot+23),fill='#78949e');txt(979,foot,'既有 32 列',18);z.rectangle((1120,foot+7,1140,foot+23),fill='#068480');txt(1149,foot,'加入碰撞組合',18)
txt(50,foot+37,'雲端 Node 20.18　｜　獨立程序、暖 100 步量 120 步　｜　不含渲染與網路，不是手機 FPS',19,'#3e5961')
if preview:
 im.thumbnail((1030,950));buf=io.BytesIO();im.save(buf,format='JPEG',quality=85);print(base64.b64encode(buf.getvalue()).decode())
else:
 (d/f'report-{stage}.md').write_text('\n'.join(head)+'\n')
 with (d/f'summary-{stage}.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(stats[0]));w.writeheader();w.writerows(stats)
 im.save(d/f'ground-{stage}.png',optimize=True)
 print('\n'.join(head))
