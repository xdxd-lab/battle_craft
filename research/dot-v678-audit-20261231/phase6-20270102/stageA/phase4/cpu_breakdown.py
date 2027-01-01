from pathlib import Path
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
import csv,json
r=Path(__file__).resolve().parent/'receipts'; rows=[]
names={'blocked':'鄰格障礙查詢','crosses':'精確掃掠相交','resolve':'側移、縮步與移動解算','terrain':'移動包圍盒與地形通行','ground':'建格、入格等其餘佔位','scan':'主索敵函式','reach':'候選列與距離等射程支援','tower':'防禦砲塔','move':'移動意圖套用及座標回寫','plan':'逐兵建立戰鬥／移動意圖','combat':'其餘戰鬥主流程','sim':'模擬主程式、路點等','motion':'移動、空軍與特殊追擊','other':'其他遊戲模組','GC':'垃圾回收','program':'V8 未歸屬程式','runtime':'其他執行期／量測','idle':'閒置'}
for f in ['929','1201','1500']:
 d=json.load(open(r/(f+'-current-profile-0.cpuprofile')))['nodes'];v=Counter()
 for n in d:
  c=n['callFrame'];name=c['functionName'];url=c['url'].split('/')[-1];cnt=n.get('hitCount',0);line=c['lineNumber']+1
  if name=='(garbage collector)':k='GC'
  elif name=='(idle)':k='idle'
  elif name=='(program)':k='program'
  elif url=='ground-occupancy.mjs':
   if name in ('blocked','crosses'):k=name
   elif name in ('resolveOne','resolve','result'):k='resolve'
   elif name in ('envelope','clear','contains','inRect','inDisk','insideDisk','cuts','fits'):k='terrain'
   else:k='ground'
  elif url=='combat-reach.mjs':k='scan' if name=='scanSourceTargets' else 'reach'
  elif url=='defense-tower.mjs':k='tower'
  elif url=='combat.mjs' and (name=='moveUnits' or (not name and line in (812,865))):k='move'
  elif url=='combat.mjs' and not name and line==146:k='plan'
  elif url=='combat.mjs':k='combat'
  elif url=='sim.mjs':k='sim'
  elif url in ('motion.mjs','air-spacing.mjs','scourge-pursuit.mjs','scourge-contact.mjs','scarab-routing.mjs'):k='motion'
  elif not c['url'] or c['url'].startswith('node:') or url=='probe.mjs':k='runtime'
  else:k='other'
  v[k]+=cnt
 total=sum(v.values())
 rows += [dict(fixture=f,total=total,key=k,name=label,selfSamples=v[k],pct=100*v[k]/total) for k,label in names.items()]
with (r/'cpu-self-samples.csv').open('w') as fp:w=csv.DictWriter(fp,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
W,H=1080,1538;img=Image.new('RGB',(W,H),'#f5f7f8');d=ImageDraw.Draw(img)
fontpath='/usr/share/fonts/opentype/noto/NotoSansCJK-%s.ttc'
def font(size,b=False):return ImageFont.truetype(fontpath%('Bold' if b else 'Regular'),size,index=3)
def txt(x,y,s,size,fill='#152e3e',b=False):d.text((x,y),s,font=font(size,b),fill=fill)
d.rectangle((0,0,W,220),fill='#153748');txt(56,30,'BATTLECRAFT    /    v6-79    /    CPU PROFILE',26,'#a9dae4',True);txt(53,84,'1,500 兵的模擬時間花在哪裡？',53,'#ffffff',True);txt(56,167,'真實遊戲模擬・自然局 seed 193・120 步・10,207 個取樣',24,'#d4e2e7')
d.rounded_rectangle((46,247,1034,364),radius=20,fill='#e2eff0');txt(70,256,'52.95%',62,'#107478',True);txt(350,273,'地面佔位模組合計；下方青色各列均在其中。',25,'#17565b');txt(350,315,'其餘項目互斥，沒有把子函式重算一次。',23,'#406368')
large=sorted((x for x in rows if x['fixture']=='1500'),key=lambda x:-x['pct'])
yt=402;xs=450;scale=19.4;dy=48
for i,x in enumerate(large):
 y=yt+i*dy;c='#158181' if x['key'] in ('blocked','crosses','resolve','terrain','ground') else '#5d7891' if x['key'] not in ('GC','runtime','program','idle') else '#a66a3b'
 txt(58,y-4,x['name'],25);d.rounded_rectangle((xs,y+11,xs+max(2,x['pct']*scale),y+26),radius=6,fill=c)
 d.text((1005,y-4),f"{x['pct']:.2f}%",anchor='rt',font=font(24,True),fill='#264250')
d.line((58,1300,1022,1300),fill='#c7d4d8',width=2);txt(58,1320,'如何閱讀',31,'#153748',True);txt(58,1372,'每列是函式本身執行時被抽樣的比例。Node 20.18.0／Linux x86-64；',24);txt(58,1415,'未量到 GPU、繪圖或手機 FPS，不代表玩家每幀都以同一比例分配。',24);txt(58,1479,'研究取樣  2027-01-02     •     正式版未修改',21,'#526e7b')
img.save(r/'1500-CPU-分布.png',optimize=True)
